"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getClinicaId } from "@/lib/auth/get-clinica";
import type { LeadOrigem, LeadStatus } from "@/types/lead";

interface CreateLeadInput {
  nome: string;
  telefone: string;
  email: string;
  origem: LeadOrigem;
  observacoes: string;
}

interface CreateLeadResult {
  error: string | null;
}

export async function createLead(
  input: CreateLeadInput
): Promise<CreateLeadResult> {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Sessão expirada. Faça login novamente." };
  }

  if (!input.nome.trim()) {
    return { error: "Informe o nome do lead." };
  }

  // MVP: mesmo padrão de financeiro/pacientes/agenda — usuário de teste
  // ainda não tem usuarios.clinica_id preenchido, então usa auth.uid()
  // direto. Tabela `leads` já nasce sem FK de clinica_id e com RLS
  // desativada (ver SQL fornecido ao usuário), então não há bloqueio aqui.
  const { error } = await supabase.from("leads").insert({
    clinica_id: await getClinicaId(),
    nome: input.nome.trim(),
    telefone: input.telefone.trim() || null,
    email: input.email.trim() || null,
    origem: input.origem,
    status: "contato_feito",
    observacoes: input.observacoes.trim() || null,
  });

  if (error) {
    console.error("createLead: falha ao inserir em leads", error);
    return { error: "Não foi possível salvar o lead. Tente novamente." };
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
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Sessão expirada. Faça login novamente." };
  }

  const { error } = await supabase.from("leads").update({ status }).eq("id", id);

  if (error) {
    console.error("updateLeadStatus: falha ao atualizar status", error);
    return { error: "Não foi possível atualizar o status. Tente novamente." };
  }

  revalidatePath("/crm");

  return { error: null };
}
