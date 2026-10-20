"use server";

import { revalidatePath } from "next/cache";
import { erro } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import { getClinicaId } from "@/lib/auth/get-clinica";
import { semPermissao } from "@/lib/auth/permissoes";

interface ActionResult {
  error: string | null;
}

interface CreatePacienteResult extends ActionResult {
  pacienteId?: string;
}

export async function createPaciente(input: {
  nome: string;
  cpf?: string;
  telefone?: string;
  email?: string;
  dataNascimento?: string;
  profissao?: string;
  /** vazio = particular */
  convenioId?: string;
}): Promise<CreatePacienteResult> {
  // Leads também cria paciente (lead convertido vira paciente).
  const bloqueio = await semPermissao("pacientes", "leads");
  if (bloqueio) return { error: bloqueio };

  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: erro("Sessão expirada. Faça login novamente.") };

  if (!input.nome.trim()) {
    return { error: erro("Nome é obrigatório.") };
  }

  const nascimento = input.dataNascimento?.trim() || null;

  const { data, error } = await supabase
    .from("pacientes")
    .insert({
      clinica_id: await getClinicaId(),
      nome: input.nome.trim(),
      cpf: input.cpf?.trim() || null,
      telefone: input.telefone?.trim() || null,
      email: input.email?.trim() || null,
      profissao: input.profissao?.trim() || null,
      convenio_id: input.convenioId || null,
      ...(nascimento ? { data_nascimento: nascimento } : {}),
    })
    .select("id")
    .single();

  if (error) {
    console.error("createPaciente:", error);
    if (error.code === "23505") {
      return { error: erro("Já existe um paciente com esse CPF.") };
    }
    return { error: erro("Não foi possível criar o paciente. Tente novamente.") };
  }

  revalidatePath("/pacientes");
  return { error: null, pacienteId: data.id };
}

export async function updatePaciente(
  id: string,
  input: {
    nome?: string;
    cpf?: string;
    telefone?: string;
    email?: string;
    dataNascimento?: string;
    profissao?: string;
    convenioId?: string;
  }
): Promise<ActionResult> {
  const bloqueio = await semPermissao("pacientes");
  if (bloqueio) return { error: bloqueio };

  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: erro("Sessão expirada. Faça login novamente.") };

  if (input.nome !== undefined && !input.nome.trim()) {
    return { error: erro("Nome é obrigatório.") };
  }

  const clinicaId = await getClinicaId();

  const updates: Record<string, string | null> = {};
  if (input.nome !== undefined) updates.nome = input.nome.trim();
  if (input.cpf !== undefined) updates.cpf = input.cpf.trim() || null;
  if (input.telefone !== undefined) updates.telefone = input.telefone.trim() || null;
  if (input.email !== undefined) updates.email = input.email.trim() || null;
  if (input.dataNascimento !== undefined) updates.data_nascimento = input.dataNascimento.trim() || null;
  if (input.profissao !== undefined) updates.profissao = input.profissao.trim() || null;
  if (input.convenioId !== undefined) updates.convenio_id = input.convenioId || null;

  const { error } = await supabase
    .from("pacientes")
    .update(updates)
    .eq("id", id)
    .eq("clinica_id", clinicaId);

  if (error) {
    console.error("updatePaciente:", error);
    if (error.code === "23505") {
      return { error: erro("Já existe um paciente com esse CPF.") };
    }
    return { error: erro("Não foi possível atualizar o paciente. Tente novamente.") };
  }

  revalidatePath("/pacientes");
  return { error: null };
}

export async function deletePaciente(id: string): Promise<ActionResult> {
  const bloqueio = await semPermissao("pacientes");
  if (bloqueio) return { error: bloqueio };

  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: erro("Sessão expirada. Faça login novamente.") };

  const clinicaId = await getClinicaId();

  const { error } = await supabase
    .from("pacientes")
    .delete()
    .eq("id", id)
    .eq("clinica_id", clinicaId);

  if (error) {
    console.error("deletePaciente:", error);
    return { error: erro("Não foi possível excluir o paciente. Tente novamente.") };
  }

  revalidatePath("/pacientes");
  return { error: null };
}
