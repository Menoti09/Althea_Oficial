"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getClinicaId } from "@/lib/auth/get-clinica";
import type { LancamentoTipo } from "@/types/dashboard";

interface CreateLancamentoInput {
  tipo: LancamentoTipo;
  descricao: string;
  valor: number;
  categoria: string;
  data: string;
}

interface CreateLancamentoResult {
  error: string | null;
}

export async function createLancamento(
  input: CreateLancamentoInput
): Promise<CreateLancamentoResult> {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Sessão expirada. Faça login novamente." };
  }

  if (!input.descricao.trim()) {
    return { error: "Informe uma descrição." };
  }

  if (!Number.isFinite(input.valor) || input.valor <= 0) {
    return { error: "Informe um valor válido." };
  }

  if (!input.data) {
    return { error: "Informe a data do lançamento." };
  }

  // MVP: usuário de teste ainda não tem usuarios.clinica_id preenchido.
  // Usa auth.uid() diretamente como clinica_id. O schema real usa nomes
  // em português: clinica_id (não clinic_id) e data_lancamento (não data).
  const { error } = await supabase.from("lancamentos").insert({
    clinica_id: await getClinicaId(),
    tipo: input.tipo,
    categoria: input.categoria,
    descricao: input.descricao.trim(),
    valor: input.valor,
    data_lancamento: input.data,
  });

  if (error) {
    console.error("createLancamento: falha ao inserir em lancamentos", error);
    return { error: "Não foi possível salvar o lançamento. Tente novamente." };
  }

  revalidatePath("/financeiro");
  revalidatePath("/dashboard");

  return { error: null };
}
