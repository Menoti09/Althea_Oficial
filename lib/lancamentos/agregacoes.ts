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
  /** 0 = janeiro — a UI remonta o rótulo no idioma do usuário. */
  monthIndex: number;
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
      monthIndex: mes.getUTCMonth(),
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

export interface LancamentoComFormaPagamento extends LancamentoValorRow {
  forma_pagamento: string | null;
}

export interface MixModalidade {
  formaPagamento: string;
  total: number;
  percentual: number;
}

export interface MixRecebimento {
  /** Da maior fatia pra menor. Vazio se nenhuma receita tiver forma_pagamento. */
  modalidades: MixModalidade[];
  /** Receitas com forma_pagamento preenchida — é o denominador do percentual. */
  qtdComForma: number;
  /** Total de receitas do período, com ou sem forma_pagamento. */
  qtdTotal: number;
}

/** Mix real de recebimento: percentual de cada forma de pagamento sobre o
 *  total de RECEITAS que têm forma_pagamento preenchida. Despesas não
 *  entram (forma de pagamento só é relevante pro que a clínica recebe) e
 *  receitas sem forma_pagamento não entram no percentual, mas contam em
 *  `qtdTotal` pra deixar claro quanto da amostra ficou de fora. */
export function agruparPorFormaPagamento(
  rows: LancamentoComFormaPagamento[]
): MixRecebimento {
  const receitas = rows.filter((row) => row.tipo === "receita");
  const comForma = receitas.filter((row) => row.forma_pagamento !== null);

  const totalComForma = comForma.reduce((sum, row) => sum + Number(row.valor), 0);

  const totaisPorModalidade = new Map<string, number>();
  for (const row of comForma) {
    const forma = row.forma_pagamento as string;
    totaisPorModalidade.set(
      forma,
      (totaisPorModalidade.get(forma) ?? 0) + Number(row.valor)
    );
  }

  const modalidades: MixModalidade[] = Array.from(totaisPorModalidade.entries())
    .map(([formaPagamento, total]) => ({
      formaPagamento,
      total,
      percentual: totalComForma > 0 ? (total / totalComForma) * 100 : 0,
    }))
    .sort((a, b) => b.total - a.total);

  return {
    modalidades,
    qtdComForma: comForma.length,
    qtdTotal: receitas.length,
  };
}
