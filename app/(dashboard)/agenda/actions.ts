"use server";

import { revalidatePath } from "next/cache";
import { erro } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import { getClinicaId } from "@/lib/auth/get-clinica";
import { semPermissao } from "@/lib/auth/permissoes";
import { toISODate } from "@/lib/calculos";
import { avancarLeadDoPaciente } from "@/lib/crm/avancar-lead";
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
/** true = lançamento criado, ou intencionalmente pulado (sem valor, ou já existe). false = falhou de verdade. */
async function criarLancamentoAutomatico(
  supabase: SupabaseServerClient,
  clinicaId: string,
  agendamento: AgendamentoContext
): Promise<boolean> {
  if (agendamento.valorCobrado === null || agendamento.valorCobrado <= 0) {
    return true;
  }

  const { data: existente } = await supabase
    .from("lancamentos")
    .select("id")
    .eq("agendamento_id", agendamento.id)
    .maybeSingle();

  if (existente) return true;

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
    return false;
  }

  // Primeira receita de verdade pra esse paciente (não só um agendamento
  // marcado, um valor efetivamente cobrado) — se ele veio de um lead ainda
  // aberto no CRM, esse é o sinal mais forte de conversão que existe.
  await avancarLeadDoPaciente(supabase, agendamento.pacienteId, "convertido");

  return true;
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
  aviso: string | null;
}

const AVISO_LANCAMENTO_FALHOU =
  "Agendamento salvo, mas não foi possível lançar a receita automaticamente. Lance manualmente no Financeiro.";

export async function createAgendamento(
  input: CreateAgendamentoInput
): Promise<CreateAgendamentoResult> {
  const bloqueio = await semPermissao("agenda");
  if (bloqueio) return { error: bloqueio, aviso: null };

  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: erro("Sessão expirada. Faça login novamente."), aviso: null };
  }

  if (!input.pacienteId) {
    return { error: erro("Selecione um paciente."), aviso: null };
  }

  if (!input.dataHora) {
    return { error: erro("Informe a data e hora do agendamento."), aviso: null };
  }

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
    return { error: erro("Não foi possível salvar o agendamento. Tente novamente."), aviso: null };
  }

  // Paciente recebeu um agendamento de verdade — se ele veio de um lead
  // ainda em "contato feito", isso já é sinal de interesse confirmado.
  await avancarLeadDoPaciente(supabase, input.pacienteId, "interesse_confirmado");

  let lancamentoOk = true;
  if (input.status === "realizado") {
    lancamentoOk = await criarLancamentoAutomatico(supabase, await getClinicaId(), {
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

  return { error: null, aviso: lancamentoOk ? null : erro(AVISO_LANCAMENTO_FALHOU) };
}

interface UpdateAgendamentoInput {
  pacienteId: string;
  procedimentoId: string | null;
  dataHora: string;
  status: AgendamentoStatus;
  valorCobrado: number | null;
}

export async function updateAgendamento(
  id: string,
  input: UpdateAgendamentoInput
): Promise<CreateAgendamentoResult> {
  const bloqueio = await semPermissao("agenda");
  if (bloqueio) return { error: bloqueio, aviso: null };

  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: erro("Sessão expirada. Faça login novamente."), aviso: null };
  }

  if (!input.pacienteId) {
    return { error: erro("Selecione um paciente."), aviso: null };
  }

  if (!input.dataHora) {
    return { error: erro("Informe a data e hora do agendamento."), aviso: null };
  }

  const clinicaId = await getClinicaId();

  const { error } = await supabase
    .from("agendamentos")
    .update({
      paciente_id: input.pacienteId,
      procedimento_id: input.procedimentoId,
      data_hora: input.dataHora,
      status: input.status,
      valor_cobrado: input.valorCobrado,
    })
    .eq("id", id)
    .eq("clinica_id", clinicaId);

  if (error) {
    console.error("updateAgendamento: falha ao atualizar agendamento", error);
    return { error: erro("Não foi possível salvar as alterações. Tente novamente."), aviso: null };
  }

  // Reconstrói o lançamento automático do zero em vez de tentar diferenciar
  // o que mudou (paciente/procedimento/valor) — mais simples e sempre
  // consistente: remove o vínculo antigo (se houver) e recria se o status
  // final for "realizado".
  await removerLancamentoAutomatico(supabase, id);

  let lancamentoOk = true;
  if (input.status === "realizado") {
    lancamentoOk = await criarLancamentoAutomatico(supabase, clinicaId, {
      id,
      pacienteId: input.pacienteId,
      procedimentoId: input.procedimentoId,
      valorCobrado: input.valorCobrado,
      dataHora: input.dataHora,
    });
  }

  revalidatePath("/agenda");
  revalidatePath("/dashboard");
  revalidatePath("/financeiro");

  return { error: null, aviso: lancamentoOk ? null : erro(AVISO_LANCAMENTO_FALHOU) };
}

interface UpdateAgendamentoStatusResult {
  error: string | null;
  aviso: string | null;
}

export async function updateAgendamentoStatus(
  id: string,
  status: AgendamentoStatus
): Promise<UpdateAgendamentoStatusResult> {
  const bloqueio = await semPermissao("agenda");
  if (bloqueio) return { error: bloqueio, aviso: null };

  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: erro("Sessão expirada. Faça login novamente."), aviso: null };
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
    return { error: erro("Agendamento não encontrado."), aviso: null };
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
    return { error: erro("Não foi possível atualizar o status. Tente novamente."), aviso: null };
  }

  // Sincroniza o lançamento de receita automático com a mudança de status.
  let lancamentoOk = true;
  if (status === "realizado" && previousStatus !== "realizado") {
    lancamentoOk = await criarLancamentoAutomatico(supabase, await getClinicaId(), {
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

  return { error: null, aviso: lancamentoOk ? null : erro(AVISO_LANCAMENTO_FALHOU) };
}
