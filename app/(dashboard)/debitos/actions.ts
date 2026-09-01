"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getClinicaId } from "@/lib/auth/get-clinica";

interface ActionResult {
  error: string | null;
}

interface CreateDebitoInput {
  pacienteId: string;
  descricao: string;
  valor: number;
  vencimento: string | null;
  orcamentoId?: string | null;
}

export async function createDebito(
  input: CreateDebitoInput
): Promise<ActionResult> {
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

  if (!input.descricao.trim()) {
    return { error: "Informe a descrição do débito." };
  }

  if (input.valor <= 0) {
    return { error: "O valor precisa ser maior que zero." };
  }

  const { error } = await supabase.from("debitos").insert({
    clinica_id: await getClinicaId(),
    paciente_id: input.pacienteId,
    orcamento_id: input.orcamentoId ?? null,
    descricao: input.descricao.trim(),
    valor: input.valor,
    vencimento: input.vencimento,
  });

  if (error) {
    console.error("createDebito: falha ao inserir em debitos", error);
    return { error: "Não foi possível criar o débito. Tente novamente." };
  }

  revalidatePath("/debitos");

  return { error: null };
}

interface RegistrarPagamentoInput {
  debitoId: string;
  formaPagamentoId: string;
  valor: number;
  dataPagamento: string;
}

export async function registrarPagamento(
  input: RegistrarPagamentoInput
): Promise<ActionResult> {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Sessão expirada. Faça login novamente." };
  }

  if (input.valor <= 0) {
    return { error: "O valor precisa ser maior que zero." };
  }

  const clinicaId = await getClinicaId();

  // Forma de pagamento: taxa e prazo são copiados para o pagamento,
  // porque a configuração pode mudar depois.
  const { data: forma, error: formaError } = await supabase
    .from("formas_pagamento")
    .select("id, nome, taxa_percentual, prazo_dias")
    .eq("id", input.formaPagamentoId)
    .single();

  if (formaError || !forma) {
    return { error: "Forma de pagamento não encontrada." };
  }

  // Saldo restante — impede pagar mais do que se deve.
  const { data: saldoRow, error: saldoError } = await supabase
    .from("debitos_com_saldo")
    .select("saldo, descricao")
    .eq("id", input.debitoId)
    .single();

  if (saldoError || !saldoRow) {
    return { error: "Débito não encontrado." };
  }

  const saldo = Number(saldoRow.saldo);

  if (input.valor > saldo) {
    return {
      error: `Valor acima do saldo devedor (restam R$ ${saldo.toFixed(2)}).`,
    };
  }

  const taxaPercentual = Number(forma.taxa_percentual);
  const taxaValor = Number((input.valor * taxaPercentual / 100).toFixed(2));

  const dataRecebimento = new Date(`${input.dataPagamento}T12:00:00`);
  dataRecebimento.setDate(dataRecebimento.getDate() + Number(forma.prazo_dias));
  const dataRecebimentoISO = dataRecebimento.toISOString().slice(0, 10);

  // Receita bruta no financeiro.
  const { data: lancamento, error: lancError } = await supabase
    .from("lancamentos")
    .insert({
      clinica_id: clinicaId,
      tipo: "receita",
      categoria: "Recebimento de paciente",
      descricao: saldoRow.descricao,
      valor: input.valor,
      data_lancamento: input.dataPagamento,
    })
    .select("id")
    .single();

  if (lancError) {
    console.error("registrarPagamento: falha ao lançar receita", lancError);
    return { error: "Não foi possível lançar a receita. Tente novamente." };
  }

  // Taxa da maquininha entra como despesa separada, para aparecer no custo real.
  if (taxaValor > 0) {
    const { error: taxaError } = await supabase.from("lancamentos").insert({
      clinica_id: clinicaId,
      tipo: "despesa",
      categoria: "Taxas de cartão",
      descricao: `${forma.nome} — ${taxaPercentual}% sobre ${saldoRow.descricao}`,
      valor: taxaValor,
      data_lancamento: input.dataPagamento,
    });

    if (taxaError) {
      console.error("registrarPagamento: falha ao lançar taxa", taxaError);
    }
  }

  const { error } = await supabase.from("debito_pagamentos").insert({
    clinica_id: clinicaId,
    debito_id: input.debitoId,
    forma_pagamento_id: forma.id,
    forma_nome: forma.nome,
    valor: input.valor,
    taxa_percentual: taxaPercentual,
    taxa_valor: taxaValor,
    data_pagamento: input.dataPagamento,
    data_recebimento: dataRecebimentoISO,
    lancamento_id: lancamento.id,
  });

  if (error) {
    console.error("registrarPagamento: falha ao inserir pagamento", error);
    return { error: "Não foi possível registrar o pagamento. Tente novamente." };
  }

  revalidatePath("/debitos");
  revalidatePath("/financeiro");

  return { error: null };
}

export async function removerPagamento(id: string): Promise<ActionResult> {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Sessão expirada. Faça login novamente." };
  }

  const { data: pagamento } = await supabase
    .from("debito_pagamentos")
    .select("lancamento_id")
    .eq("id", id)
    .single();

  const { error } = await supabase
    .from("debito_pagamentos")
    .delete()
    .eq("id", id);

  if (error) {
    console.error("removerPagamento: falha ao remover", error);
    return { error: "Não foi possível remover o pagamento. Tente novamente." };
  }

  // A receita correspondente sai junto; a despesa de taxa fica órfã de propósito
  // (não guardamos o id dela) — remover na mão pelo Financeiro se necessário.
  if (pagamento?.lancamento_id) {
    await supabase.from("lancamentos").delete().eq("id", pagamento.lancamento_id);
  }

  revalidatePath("/debitos");
  revalidatePath("/financeiro");

  return { error: null };
}