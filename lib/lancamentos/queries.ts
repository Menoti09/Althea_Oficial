import { createClient } from "@/lib/supabase/server";
import { getClinicaId } from "@/lib/auth/get-clinica";
import { toISODate } from "@/lib/calculos";
import type { LancamentoComCategoria } from "@/lib/lancamentos/agregacoes";

export interface LancamentoPeriodo extends LancamentoComCategoria {
  forma_pagamento: string | null;
  parcelas: number | null;
}

/**
 * Lancamentos da clinica do usuario logado no intervalo [start, end).
 * Filtra `clinica_id` explicitamente (nao depende so do RLS) e usa
 * `toISODate` pros limites — nunca `Date.UTC`/`toISOString` direto numa
 * coluna `date`. Server-only (le cookies via lib/supabase/server) — chamar
 * apenas de Server Components/Server Actions, nunca de um client component.
 *
 * Inclui forma_pagamento/parcelas (migration 012) — como essa e a unica
 * funcao central de busca de lancamentos, Dashboard e Relatorios passam a
 * depender dessas colunas tambem, nao so o Financeiro.
 */
export async function getLancamentosDoPeriodo(
  start: Date,
  end: Date
): Promise<LancamentoPeriodo[]> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("lancamentos")
    .select("tipo, categoria, valor, data_lancamento, forma_pagamento, parcelas")
    .eq("clinica_id", await getClinicaId())
    .gte("data_lancamento", toISODate(start))
    .lt("data_lancamento", toISODate(end));

  if (error) {
    console.error("getLancamentosDoPeriodo: falha ao buscar lancamentos", error);
  }

  return (data ?? []).map((row) => ({
    tipo: row.tipo,
    categoria: row.categoria,
    valor: Number(row.valor),
    data_lancamento: row.data_lancamento,
    forma_pagamento: row.forma_pagamento,
    parcelas: row.parcelas === null ? null : Number(row.parcelas),
  }));
}
