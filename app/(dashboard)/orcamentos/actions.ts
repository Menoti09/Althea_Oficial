"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getClinicaId } from "@/lib/auth/get-clinica";
import type { OrcamentoStatus } from "@/types/orcamento";

interface ActionResult {
  error: string | null;
}

interface CreateOrcamentoInput {
  pacienteId: string;
  descricao: string;
}

export async function createOrcamento(
  input: CreateOrcamentoInput
): Promise<ActionResult & { id?: string }> {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Sessão expirada. Faça login novamente." };
  }

  if (!input.pacienteId) {
    return { error: "Selecione o paciente." };
  }

  const { data, error } = await supabase
    .from("orcamentos")
    .insert({
      clinica_id: await getClinicaId(),
      paciente_id: input.pacienteId,
      descricao: input.descricao.trim() || null,
    })
    .select("id")
    .single();

  if (error) {
    console.error("createOrcamento: falha ao inserir em orcamentos", error);
    return { error: "Não foi possível criar o orçamento. Tente novamente." };
  }

  revalidatePath("/orcamentos");

  return { error: null, id: data.id };
}

interface AddItemInput {
  orcamentoId: string;
  procedimentoId: string | null;
  descricao: string;
  quantidade: number;
  valorUnitario: number;
}

export async function addItem(input: AddItemInput): Promise<ActionResult> {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Sessão expirada. Faça login novamente." };
  }

  if (!input.descricao.trim()) {
    return { error: "Informe a descrição do item." };
  }

  if (input.quantidade < 1) {
    return { error: "A quantidade precisa ser pelo menos 1." };
  }

  if (input.valorUnitario < 0) {
    return { error: "O valor não pode ser negativo." };
  }

  const { error } = await supabase.from("orcamento_itens").insert({
    clinica_id: await getClinicaId(),
    orcamento_id: input.orcamentoId,
    procedimento_id: input.procedimentoId,
    descricao: input.descricao.trim(),
    quantidade: input.quantidade,
    valor_unitario: input.valorUnitario,
  });

  if (error) {
    console.error("addItem: falha ao inserir em orcamento_itens", error);
    return { error: "Não foi possível adicionar o item. Tente novamente." };
  }

  revalidatePath("/orcamentos");

  return { error: null };
}

export async function removeItem(id: string): Promise<ActionResult> {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Sessão expirada. Faça login novamente." };
  }

  const { error } = await supabase.from("orcamento_itens").delete().eq("id", id);

  if (error) {
    console.error("removeItem: falha ao remover item", error);
    return { error: "Não foi possível remover o item. Tente novamente." };
  }

  revalidatePath("/orcamentos");

  return { error: null };
}

export async function updateOrcamentoStatus(
  id: string,
  status: OrcamentoStatus
): Promise<ActionResult> {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Sessão expirada. Faça login novamente." };
  }

  const { error } = await supabase
    .from("orcamentos")
    .update({
      status,
      decidido_em: status === "aberto" ? null : new Date().toISOString(),
    })
    .eq("id", id);

  if (error) {
    console.error("updateOrcamentoStatus: falha ao atualizar status", error);
    return { error: "Não foi possível atualizar o status. Tente novamente." };
  }

  revalidatePath("/orcamentos");

  return { error: null };
}