"use server";

import { revalidatePath } from "next/cache";
import { erro } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import { getClinicaId } from "@/lib/auth/get-clinica";
import { semPermissao } from "@/lib/auth/permissoes";
import { avancarLeadDoPaciente } from "@/lib/crm/avancar-lead";

interface ActionResult {
  error: string | null;
}

export type OrcamentoStatus = "aberto" | "aprovado" | "recusado";

/**
 * Cria um orçamento com um único item (descrição + valor). O módulo ainda
 * não tem UI para orçamentos com vários itens/procedimentos — cobre o caso
 * de uso mínimo (registrar "orcei X por R$Y para esse paciente").
 * valor_total (exibido na lista) vem da view orcamentos_com_total, somando
 * os itens — não existe como coluna na tabela orcamentos.
 */
export async function createOrcamento(input: {
  pacienteId: string;
  descricao: string;
  valor: number;
}): Promise<ActionResult> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: erro("Sessão expirada. Faça login novamente.") };
  const bloqueio = await semPermissao("pacientes");
  if (bloqueio) return { error: bloqueio };

  if (!input.descricao.trim()) {
    return { error: erro("Informe uma descrição.") };
  }
  if (!Number.isFinite(input.valor) || input.valor <= 0) {
    return { error: erro("Informe um valor válido.") };
  }

  const clinicaId = await getClinicaId();

  const { data: orcamento, error: orcamentoError } = await supabase
    .from("orcamentos")
    .insert({
      clinica_id: clinicaId,
      paciente_id: input.pacienteId,
      descricao: input.descricao.trim(),
      status: "aberto",
    })
    .select("id")
    .single();

  if (orcamentoError || !orcamento) {
    console.error("createOrcamento: falha ao inserir orcamento", orcamentoError);
    return { error: erro("Não foi possível criar o orçamento. Tente novamente.") };
  }

  const { error: itemError } = await supabase.from("orcamento_itens").insert({
    clinica_id: clinicaId,
    orcamento_id: orcamento.id,
    descricao: input.descricao.trim(),
    quantidade: 1,
    valor_unitario: input.valor,
  });

  if (itemError) {
    console.error("createOrcamento: falha ao inserir orcamento_itens", itemError);
    // Reverte o orçamento vazio em vez de deixar um registro sem valor_total
    // (a view soma os itens — sem item, valor_total fica 0 pra sempre).
    await supabase.from("orcamentos").delete().eq("id", orcamento.id);
    return { error: erro("Não foi possível salvar o valor do orçamento. Tente novamente.") };
  }

  revalidatePath("/pacientes");
  return { error: null };
}

/** Muda o status do orçamento (aprovar/recusar) — não existia caminho
 *  nenhum pra isso na UI antes, ficava "aberto" pra sempre. Aprovar avança
 *  automaticamente o lead vinculado a esse paciente no CRM, se houver. */
export async function updateOrcamentoStatus(
  id: string,
  pacienteId: string,
  status: OrcamentoStatus
): Promise<ActionResult> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: erro("Sessão expirada. Faça login novamente.") };
  const bloqueio = await semPermissao("pacientes");
  if (bloqueio) return { error: bloqueio };

  const clinicaId = await getClinicaId();

  const { error } = await supabase
    .from("orcamentos")
    .update({
      status,
      decidido_em: status === "aberto" ? null : new Date().toISOString(),
    })
    .eq("id", id)
    .eq("clinica_id", clinicaId);

  if (error) {
    console.error("updateOrcamentoStatus: falha ao atualizar status", error);
    return { error: erro("Não foi possível atualizar o orçamento. Tente novamente.") };
  }

  if (status === "aprovado") {
    await avancarLeadDoPaciente(supabase, pacienteId, "proposta_enviada");
  }

  revalidatePath("/pacientes");
  return { error: null };
}
