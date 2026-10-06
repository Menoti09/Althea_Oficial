"use server";

import { revalidatePath } from "next/cache";
import { erro } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import { getClinicaId } from "@/lib/auth/get-clinica";
import { semPermissao } from "@/lib/auth/permissoes";
import type { FormaPagamento, LancamentoTipo } from "@/types/dashboard";

const FORMAS_PAGAMENTO: FormaPagamento[] = [
  "dinheiro_pix",
  "debito",
  "credito_vista",
  "credito_parcelado",
];

interface CreateLancamentoInput {
  tipo: LancamentoTipo;
  descricao: string;
  valor: number;
  categoria: string;
  data: string;
  /** Opcional — lançamento sem forma de pagamento continua válido. */
  formaPagamento?: FormaPagamento | null;
  /** Só é gravado quando formaPagamento === "credito_parcelado" — em
   *  qualquer outro caso é forçado a null aqui, mesmo que o chamador
   *  mande um valor (o cliente não é uma borda confiável). */
  parcelas?: number | null;
}

interface CreateLancamentoResult {
  error: string | null;
}

export async function createLancamento(
  input: CreateLancamentoInput
): Promise<CreateLancamentoResult> {
  const bloqueio = await semPermissao("lancamentos", "recebimentos");
  if (bloqueio) return { error: bloqueio };

  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: erro("Sessão expirada. Faça login novamente.") };
  }

  if (!input.descricao.trim()) {
    return { error: erro("Informe uma descrição.") };
  }

  if (!Number.isFinite(input.valor) || input.valor <= 0) {
    return { error: erro("Informe um valor válido.") };
  }

  if (!input.data) {
    return { error: erro("Informe a data do lançamento.") };
  }

  if (
    input.formaPagamento !== undefined &&
    input.formaPagamento !== null &&
    !FORMAS_PAGAMENTO.includes(input.formaPagamento)
  ) {
    return { error: erro("Forma de pagamento inválida.") };
  }

  // Forma de pagamento só é relevante pra receita — nunca grava em
  // despesa, independente do que o cliente mandou.
  const formaPagamento =
    input.tipo === "receita" ? input.formaPagamento ?? null : null;
  const isParcelado = formaPagamento === "credito_parcelado";

  if (isParcelado && (!Number.isInteger(input.parcelas) || (input.parcelas as number) < 2)) {
    return { error: erro("Informe o número de parcelas (mínimo 2).") };
  }

  // Nunca grava parcelas fora de credito_parcelado, independente do que o
  // cliente mandou — evita lançamento em débito/à vista com parcelas > 0.
  const parcelas = isParcelado ? input.parcelas : null;

  const { error } = await supabase.from("lancamentos").insert({
    clinica_id: await getClinicaId(),
    tipo: input.tipo,
    categoria: input.categoria,
    descricao: input.descricao.trim(),
    valor: input.valor,
    data_lancamento: input.data,
    forma_pagamento: formaPagamento,
    parcelas,
  });

  if (error) {
    console.error("createLancamento: falha ao inserir em lancamentos", error);
    return { error: erro("Não foi possível salvar o lançamento. Tente novamente.") };
  }

  revalidatePath("/financeiro");
  revalidatePath("/dashboard");

  return { error: null };
}
