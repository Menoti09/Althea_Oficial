"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getClinicaId } from "@/lib/auth/get-clinica";
import { toISODate } from "@/lib/calculos";
import type { AgendamentoStatus } from "@/types/agendamento";

type SupabaseServerClient = ReturnType<typeof createClient>;

interface AgendamentoContext {
  id: string;
  pacienteId: string;
  procedimentoId: string | null;
  valorCobrado: number | null;
  dataHora: string;
}

/**
 * Cria o lançamento de receita automático quando um agendamento vira
 * "realizado" — guarda `agendamento_id` pra poder identificar/remover
 * depois. Não faz nada se não houver valor cobrado (nada pra faturar) ou
 * se já existir um lançamento pra esse agendamento (evita duplicar).
 */
async function criarLancamentoAutomatico(
  supabase: SupabaseServerClient,
  clinicaId: string,
  agendamento: AgendamentoContext
) {
  if (agendamento.valorCobrado === null || agendamento.valorCobrado <= 0) {
    return;
  }

  const { data: existente } = await supabase
    .from("lancamentos")
    .select("id")
    .eq("agendamento_id", agendamento.id)
    .maybeSingle();

  if (existente) return;

  const { data: paciente } = await supabase
    .from("pacientes")
    .select("nome")
    .eq("id", agendamento.pacienteId)
    .maybeSingle();

  let procedimentoNome: string | null = null;
  if (agendamento.procedimentoId) {
    const { data: procedimento } = await supabase
      .from("procedimentos")
      .select("nome")
      .eq("id", agendamento.procedimentoId)
      .maybeSingle();
    procedimentoNome = procedimento?.nome ?? null;
  }

  const pacienteNome = paciente?.nome ?? "Paciente";
  const descricao = procedimentoNome
    ? `${pacienteNome} - ${procedimentoNome}`
    : pacienteNome;

  const { error } = await supabase.from("lancamentos").insert({
    clinica_id: clinicaId,
    tipo: "receita",
    categoria: "Consulta",
    descricao,
    valor: agendamento.valorCobrado,
    data_lancamento: toISODate(new Date(agendamento.dataHora)),
    agendamento_id: agendamento.id,
  });

  if (error) {
    console.error(
      "criarLancamentoAutomatico: falha ao inserir lancamento",
      error
    );
  }
}

/** Remove o lançamento automático associado a um agendamento (se existir). */
async function removerLancamentoAutomatico(
  supabase: SupabaseServerClient,
  agendamentoId: string
) {
  const { error } = await supabase
    .from("lancamentos")
    .delete()
    .eq("agendamento_id", agendamentoId);

  if (error) {
    console.error(
      "removerLancamentoAutomatico: falha ao remover lancamento",
      error
    );
  }
}

interface CreateAgendamentoInput {
  pacienteId: string;
  procedimentoId: string | null;
  dataHora: string;
  status: AgendamentoStatus;
  valorCobrado: number | null;
}

interface CreateAgendamentoResult {
  error: string | null;
}

export async function createAgendamento(
  input: CreateAgendamentoInput
): Promise<CreateAgendamentoResult> {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Sessão expirada. Faça login novamente." };
  }

  if (!input.pacienteId) {
    return { error: "Selecione um paciente." };
  }

  if (!input.dataHora) {
    return { error: "Informe a data e hora do agendamento." };
  }

  // MVP: mesmo padrão de financeiro/pacientes — usuário de teste ainda não
  // tem usuarios.clinica_id preenchido, então usa auth.uid() direto. Exige
  // FK removida e RLS desativada em `agendamentos` (migration 005).
  const { data: inserted, error } = await supabase
    .from("agendamentos")
    .insert({
      clinica_id: await getClinicaId(),
      paciente_id: input.pacienteId,
      procedimento_id: input.procedimentoId,
      data_hora: input.dataHora,
      status: input.status,
      valor_cobrado: input.valorCobrado,
    })
    .select("id")
    .single();

  if (error || !inserted) {
    console.error("createAgendamento: falha ao inserir em agendamentos", error);
    return { error: "Não foi possível salvar o agendamento. Tente novamente." };
  }

  if (input.status === "realizado") {
    await criarLancamentoAutomatico(supabase, await getClinicaId(), {
      id: inserted.id,
      pacienteId: input.pacienteId,
      procedimentoId: input.procedimentoId,
      valorCobrado: input.valorCobrado,
      dataHora: input.dataHora,
    });
  }

  revalidatePath("/agenda");
  revalidatePath("/dashboard");
  revalidatePath("/financeiro");

  return { error: null };
}

interface UpdateAgendamentoStatusResult {
  error: string | null;
}

export async function updateAgendamentoStatus(
  id: string,
  status: AgendamentoStatus
): Promise<UpdateAgendamentoStatusResult> {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Sessão expirada. Faça login novamente." };
  }

  const { data: agendamento, error: fetchError } = await supabase
    .from("agendamentos")
    .select("id, paciente_id, procedimento_id, valor_cobrado, data_hora, status")
    .eq("id", id)
    .maybeSingle();

  if (fetchError || !agendamento) {
    console.error(
      "updateAgendamentoStatus: falha ao buscar agendamento",
      fetchError
    );
    return { error: "Agendamento não encontrado." };
  }

  const previousStatus = agendamento.status as AgendamentoStatus;

  const { error: updateError } = await supabase
    .from("agendamentos")
    .update({ status })
    .eq("id", id);

  if (updateError) {
    console.error(
      "updateAgendamentoStatus: falha ao atualizar status",
      updateError
    );
    return { error: "Não foi possível atualizar o status. Tente novamente." };
  }

  // Sincroniza o lançamento de receita automático com a mudança de status.
  if (status === "realizado" && previousStatus !== "realizado") {
    await criarLancamentoAutomatico(supabase, await getClinicaId(), {
      id: agendamento.id,
      pacienteId: agendamento.paciente_id,
      procedimentoId: agendamento.procedimento_id,
      valorCobrado:
        agendamento.valor_cobrado === null ? null : Number(agendamento.valor_cobrado),
      dataHora: agendamento.data_hora,
    });
  } else if (previousStatus === "realizado" && status !== "realizado") {
    await removerLancamentoAutomatico(supabase, id);
  }

  revalidatePath("/agenda");
  revalidatePath("/dashboard");
  revalidatePath("/financeiro");

  return { error: null };
}
