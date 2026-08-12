"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getClinicaId } from "@/lib/auth/get-clinica";

interface CreateProcedimentoInput {
  nome: string;
  precoVenda: number;
  custoMaterial: number;
  custoLaboratorio: number;
  duracaoMinutos: number;
  custoHoraProfissional: number;
}

interface CreateProcedimentoResult {
  error: string | null;
}

export async function createProcedimento(
  input: CreateProcedimentoInput
): Promise<CreateProcedimentoResult> {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Sessão expirada. Faça login novamente." };
  }

  if (!input.nome.trim()) {
    return { error: "Informe o nome do procedimento." };
  }

  if (!Number.isFinite(input.precoVenda) || input.precoVenda <= 0) {
    return { error: "Informe um preço de venda válido." };
  }

  // MVP: mesmo padrão de pacientes/agendamentos — usuário de teste ainda
  // não tem usuarios.clinica_id preenchido, então usa auth.uid() direto.
  // Exige FK removida e RLS desativada em `procedimentos` (migration 006).
  const { error } = await supabase.from("procedimentos").insert({
    clinica_id: await getClinicaId(),
    nome: input.nome.trim(),
    preco_venda: input.precoVenda,
    custo_material: input.custoMaterial,
    custo_laboratorio: input.custoLaboratorio,
    duracao_minutos: input.duracaoMinutos,
    custo_hora_profissional: input.custoHoraProfissional,
  });

  if (error) {
    console.error(
      "createProcedimento: falha ao inserir em procedimentos",
      error
    );
    return { error: "Não foi possível salvar o procedimento. Tente novamente." };
  }

  revalidatePath("/procedimentos");

  return { error: null };
}
