"use server";

import { revalidatePath } from "next/cache";
import { erro } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import { getClinicaId } from "@/lib/auth/get-clinica";
import { semPermissao } from "@/lib/auth/permissoes";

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
  const bloqueio = await semPermissao("procedimentos");
  if (bloqueio) return { error: bloqueio };

  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: erro("Sessão expirada. Faça login novamente.") };
  }

  if (!input.nome.trim()) {
    return { error: erro("Informe o nome do procedimento.") };
  }

  if (!Number.isFinite(input.precoVenda) || input.precoVenda <= 0) {
    return { error: erro("Informe um preço de venda válido.") };
  }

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
    return { error: erro("Não foi possível salvar o procedimento. Tente novamente.") };
  }

  revalidatePath("/procedimentos");

  return { error: null };
}

export async function updateProcedimento(
  id: string,
  input: CreateProcedimentoInput
): Promise<CreateProcedimentoResult> {
  const bloqueio = await semPermissao("procedimentos");
  if (bloqueio) return { error: bloqueio };

  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: erro("Sessão expirada. Faça login novamente.") };
  }

  if (!input.nome.trim()) {
    return { error: erro("Informe o nome do procedimento.") };
  }

  if (!Number.isFinite(input.precoVenda) || input.precoVenda <= 0) {
    return { error: erro("Informe um preço de venda válido.") };
  }

  const { error } = await supabase
    .from("procedimentos")
    .update({
      nome: input.nome.trim(),
      preco_venda: input.precoVenda,
      custo_material: input.custoMaterial,
      custo_laboratorio: input.custoLaboratorio,
      duracao_minutos: input.duracaoMinutos,
      custo_hora_profissional: input.custoHoraProfissional,
    })
    .eq("id", id)
    .eq("clinica_id", await getClinicaId());

  if (error) {
    console.error(
      "updateProcedimento: falha ao atualizar procedimento",
      error
    );
    return { error: erro("Não foi possível salvar as alterações. Tente novamente.") };
  }

  revalidatePath("/procedimentos");

  return { error: null };
}
