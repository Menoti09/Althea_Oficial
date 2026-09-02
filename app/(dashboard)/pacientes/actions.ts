"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getClinicaId } from "@/lib/auth/get-clinica";

interface ActionResult {
  error: string | null;
}

export async function createPaciente(input: {
  nome: string;
  cpf?: string;
  telefone?: string;
  email?: string;
  dataNascimento?: string;
}): Promise<ActionResult> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Sessao expirada." };

  if (!input.nome.trim()) {
    return { error: "Nome e obrigatorio." };
  }

  const nascimento = input.dataNascimento?.trim() || null;

  const { error } = await supabase.from("pacientes").insert({
    clinica_id: await getClinicaId(),
    nome: input.nome.trim(),
    cpf: input.cpf?.trim() || null,
    telefone: input.telefone?.trim() || null,
    email: input.email?.trim() || null,
    ...(nascimento ? { data_nascimento: nascimento } : {}),
  });

  if (error) {
    console.error("createPaciente:", error);
    if (error.code === "23505") {
      return { error: "Ja existe um paciente com esse CPF." };
    }
    return { error: `Erro ao criar: ${error.message}` };
  }

  revalidatePath("/pacientes");
  return { error: null };
}

export async function updatePaciente(
  id: string,
  input: {
    nome?: string;
    cpf?: string;
    telefone?: string;
    email?: string;
  }
): Promise<ActionResult> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Sessao expirada." };

  if (input.nome !== undefined && !input.nome.trim()) {
    return { error: "Nome e obrigatorio." };
  }

  const clinicaId = await getClinicaId();

  const updates: Record<string, string | null> = {};
  if (input.nome !== undefined) updates.nome = input.nome.trim();
  if (input.cpf !== undefined) updates.cpf = input.cpf.trim() || null;
  if (input.telefone !== undefined) updates.telefone = input.telefone.trim() || null;
  if (input.email !== undefined) updates.email = input.email.trim() || null;

  const { error } = await supabase
    .from("pacientes")
    .update(updates)
    .eq("id", id)
    .eq("clinica_id", clinicaId);

  if (error) {
    console.error("updatePaciente:", error);
    if (error.code === "23505") {
      return { error: "Ja existe um paciente com esse CPF." };
    }
    return { error: `Erro ao atualizar: ${error.message}` };
  }

  revalidatePath("/pacientes");
  return { error: null };
}

export async function deletePaciente(id: string): Promise<ActionResult> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Sessao expirada." };

  const clinicaId = await getClinicaId();

  const { error } = await supabase
    .from("pacientes")
    .delete()
    .eq("id", id)
    .eq("clinica_id", clinicaId);

  if (error) {
    console.error("deletePaciente:", error);
    return { error: "Erro ao deletar paciente." };
  }

  revalidatePath("/pacientes");
  return { error: null };
}