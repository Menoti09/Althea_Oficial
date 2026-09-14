import { toISODate } from "@/lib/calculos";
import { monthNameBR } from "@/lib/format";

export interface LancamentoValorRow {
  tipo: string;
  valor: number;
}

export interface LancamentoComData extends LancamentoValorRow {
  data_lancamento: string;
}

export interface LancamentoComCategoria extends LancamentoComData {
  categoria: string;
}

/** Soma o valor dos lancamentos de um tipo ("receita"/"despesa"). */
export function sumByTipo(
  rows: LancamentoValorRow[] | null | undefined,
  tipo: string
): number {
  if (!rows) return 0;
  return rows.reduce(
    (sum, row) => (row.tipo === tipo ? sum + Number(row.valor) : sum),
    0
  );
}

export interface AgrupamentoMensal {
  month: string;
  receita: number;
  despesa: number;
}

/** Agrupa lancamentos por mes, um ponto por Date em `meses` (1o dia do mes,
 *  na ordem recebida) — pra grafico de receita x despesa ao longo do tempo. */
export function agruparPorMes(
  rows: LancamentoComData[],
  meses: Date[]
): AgrupamentoMensal[] {
  return meses.map((mes) => {
    const chave = toISODate(mes).slice(0, 7);
    const doMes = rows.filter((row) => row.data_lancamento.slice(0, 7) === chave);
    return {
      month: monthNameBR(mes.getUTCMonth()).slice(0, 3),
      receita: sumByTipo(doMes, "receita"),
      despesa: sumByTipo(doMes, "despesa"),
    };
  });
}

export interface CategoriaTotal {
  categoria: string;
  total: number;
}

/** Total de receita por categoria, da maior pra menor. */
export function agruparPorCategoria(
  rows: LancamentoComCategoria[]
): CategoriaTotal[] {
  const totals = new Map<string, number>();
  for (const row of rows) {
    if (row.tipo !== "receita") continue;
    totals.set(
      row.categoria,
      (totals.get(row.categoria) ?? 0) + Number(row.valor)
    );
  }
  return Array.from(totals.entries())
    .map(([categoria, total]) => ({ categoria, total }))
    .sort((a, b) => b.total - a.total);
}
