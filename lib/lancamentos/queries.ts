import { createClient } from "@/lib/supabase/server";
import { getClinicaId } from "@/lib/auth/get-clinica";
import { toISODate } from "@/lib/calculos";
import type { LancamentoComCategoria } from "@/lib/lancamentos/agregacoes";

/**
 * Lancamentos da clinica do usuario logado no intervalo [start, end).
 * Filtra `clinica_id` explicitamente (nao depende so do RLS) e usa
 * `toISODate` pros limites — nunca `Date.UTC`/`toISOString` direto numa
 * coluna `date`. Server-only (le cookies via lib/supabase/server) — chamar
 * apenas de Server Components/Server Actions, nunca de um client component.
 */
export async function getLancamentosDoPeriodo(
  start: Date,
  end: Date
): Promise<LancamentoComCategoria[]> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("lancamentos")
    .select("tipo, categoria, valor, data_lancamento")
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
  }));
}
