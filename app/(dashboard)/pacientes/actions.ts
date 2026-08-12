"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getClinicaId } from "@/lib/auth/get-clinica";

interface CreatePacienteInput {
  nome: string;
  telefone: string;
  email: string;
  dataNascimento: string;
}

interface CreatePacienteResult {
  error: string | null;
}

export async function createPaciente(
  input: CreatePacienteInput
): Promise<CreatePacienteResult> {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Sessão expirada. Faça login novamente." };
  }

  if (!input.nome.trim()) {
    return { error: "Informe o nome do paciente." };
  }

  // MVP: mesmo padrão de app/(dashboard)/financeiro/actions.ts — usuário de
  // teste ainda não tem usuarios.clinica_id preenchido, então usa auth.uid()
  // direto. Exige RLS desativada em `pacientes` (migration 004).
  const { error } = await supabase.from("pacientes").insert({
    clinica_id: await getClinicaId(),
    nome: input.nome.trim(),
    telefone: input.telefone.trim() || null,
    email: input.email.trim() || null,
    data_nascimento: input.dataNascimento || null,
  });

  if (error) {
    console.error("createPaciente: falha ao inserir em pacientes", error);
    return { error: "Não foi possível salvar o paciente. Tente novamente." };
  }

  revalidatePath("/pacientes");

  return { error: null };
}
