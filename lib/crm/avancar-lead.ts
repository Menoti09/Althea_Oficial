import { createClient } from "@/lib/supabase/server";
import type { LeadStatus } from "@/types/lead";

type SupabaseServerClient = ReturnType<typeof createClient>;

/** Ordem do funil — usada só pra nunca regredir um lead (ex.: um
 *  agendamento novo não deve empurrar um lead já "convertido" de volta
 *  pra "interesse confirmado"). */
const ORDEM_STATUS: Record<LeadStatus, number> = {
  contato_feito: 0,
  interesse_confirmado: 1,
  proposta_enviada: 2,
  convertido: 3,
};

/**
 * Avança automaticamente o lead vinculado a um paciente, quando um evento
 * real do sistema acontece (agendamento criado, orçamento aprovado,
 * primeira receita) — nunca regride, nunca mexe se não houver lead
 * vinculado. Silenciosa por design: é um efeito colateral de uma ação
 * principal (criar agendamento, aprovar orçamento, etc.), uma falha aqui
 * não pode quebrar a ação principal, só fica logada.
 */
export async function avancarLeadDoPaciente(
  supabase: SupabaseServerClient,
  pacienteId: string,
  statusAlvo: LeadStatus
): Promise<void> {
  const { data: lead, error: fetchError } = await supabase
    .from("leads")
    .select("id, status")
    .eq("paciente_id", pacienteId)
    .maybeSingle();

  if (fetchError) {
    console.error("avancarLeadDoPaciente: falha ao buscar lead vinculado", fetchError);
    return;
  }

  if (!lead) return;

  const statusAtual = lead.status as LeadStatus;
  if (ORDEM_STATUS[statusAlvo] <= ORDEM_STATUS[statusAtual]) return;

  const { error: updateError } = await supabase
    .from("leads")
    .update({ status: statusAlvo })
    .eq("id", lead.id);

  if (updateError) {
    console.error("avancarLeadDoPaciente: falha ao atualizar status do lead", updateError);
  }
}
