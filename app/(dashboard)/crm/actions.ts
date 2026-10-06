"use server";

import { revalidatePath } from "next/cache";
import { erro } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import { getClinicaId } from "@/lib/auth/get-clinica";
import { semPermissao } from "@/lib/auth/permissoes";
import type { LeadOrigem, LeadStatus } from "@/types/lead";

interface CreateLeadInput {
  nome: string;
  telefone: string;
  email: string;
  origem: LeadOrigem;
  observacoes: string;
  valorEstimado: number | null;
}

interface CreateLeadResult {
  error: string | null;
}

export async function createLead(
  input: CreateLeadInput
): Promise<CreateLeadResult> {
  const bloqueio = await semPermissao("leads");
  if (bloqueio) return { error: bloqueio };

  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: erro("Sessão expirada. Faça login novamente.") };
  }

  if (!input.nome.trim()) {
    return { error: erro("Informe o nome do lead.") };
  }

  const { error } = await supabase.from("leads").insert({
    clinica_id: await getClinicaId(),
    nome: input.nome.trim(),
    telefone: input.telefone.trim() || null,
    email: input.email.trim() || null,
    origem: input.origem,
    status: "contato_feito",
    observacoes: input.observacoes.trim() || null,
    valor_estimado: input.valorEstimado,
  });

  if (error) {
    console.error("createLead: falha ao inserir em leads", error);
    return { error: erro("Não foi possível salvar o lead. Tente novamente.") };
  }

  revalidatePath("/crm");

  return { error: null };
}

interface UpdateLeadStatusResult {
  error: string | null;
}

export async function updateLeadStatus(
  id: string,
  status: LeadStatus
): Promise<UpdateLeadStatusResult> {
  const bloqueio = await semPermissao("leads");
  if (bloqueio) return { error: bloqueio };

  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: erro("Sessão expirada. Faça login novamente.") };
  }

  const { error } = await supabase.from("leads").update({ status }).eq("id", id);

  if (error) {
    console.error("updateLeadStatus: falha ao atualizar status", error);
    return { error: erro("Não foi possível atualizar o status. Tente novamente.") };
  }

  revalidatePath("/crm");

  return { error: null };
}

interface VincularPacienteResult {
  error: string | null;
}

/** Liga um lead a um paciente de forma permanente — é esse vínculo que
 *  destrava as automações (agendamento criado, orçamento aprovado,
 *  primeira receita avançam o lead sozinho). Sem isso, cada evento não
 *  teria como saber "esse paciente veio de qual lead". */
export async function vincularPacienteAoLead(
  leadId: string,
  pacienteId: string
): Promise<VincularPacienteResult> {
  const bloqueio = await semPermissao("leads");
  if (bloqueio) return { error: bloqueio };

  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: erro("Sessão expirada. Faça login novamente.") };
  }

  const { error } = await supabase
    .from("leads")
    .update({ paciente_id: pacienteId })
    .eq("id", leadId);

  if (error) {
    console.error("vincularPacienteAoLead: falha ao vincular", error);
    return { error: erro("Não foi possível vincular o paciente. Tente novamente.") };
  }

  revalidatePath("/crm");

  return { error: null };
}
