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
}): Promise<ActionResult> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Sessão expirada. Faça login novamente." };

  if (!input.nome.trim()) {
    return { error: "Nome é obrigatório." };
  }

  const { error } = await supabase.from("pacientes").insert({
    clinica_id: await getClinicaId(),
    nome: input.nome.trim(),
    cpf: input.cpf?.trim() || null,
    telefone: input.telefone?.trim() || null,
    email: input.email?.trim() || null,
  });

  if (error) {
    console.error("createPaciente:", error);
    return { error: "Erro ao criar paciente. Tente novamente." };
  }

  revalidatePath("/pacientes");
  return { error: null };
}
