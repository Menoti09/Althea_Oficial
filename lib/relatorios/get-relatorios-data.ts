import { createClient } from "@/lib/supabase/server";
import { monthNameBR } from "@/lib/format";
import { getPeriodRange, type PeriodoFiltro } from "@/lib/relatorios/period";

export interface RelatoriosChartPoint {
  month: string;
  receita: number;
  despesa: number;
}

export interface RelatoriosCategoriaTotal {
  categoria: string;
  total: number;
}

export interface RelatoriosData {
  receitaTotal: number;
  despesaTotal: number;
  lucroLiquido: number;
  margemLucro: number | null;
  consultasRealizadas: number;
  ticketMedio: number | null;
  chartData: RelatoriosChartPoint[];
  categoriaData: RelatoriosCategoriaTotal[];
}

interface LancamentoRow {
  tipo: string;
  categoria: string;
  valor: number;
  data_lancamento: string;
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function toISODate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function sumByTipo(rows: LancamentoRow[], tipo: string): number {
  return rows.reduce(
    (sum, row) => (row.tipo === tipo ? sum + Number(row.valor) : sum),
    0
  );
}

export async function getRelatoriosData(
  periodo: PeriodoFiltro
): Promise<RelatoriosData> {
  const supabase = createClient();
  const { start, end, months } = getPeriodRange(periodo);

  const [lancamentosResult, agendamentosResult] = await Promise.all([
    supabase
      .from("lancamentos")
      .select("tipo, categoria, valor, data_lancamento")
      .gte("data_lancamento", toISODate(start))
      .lt("data_lancamento", toISODate(end)),
    supabase
      .from("agendamentos")
      .select("id, valor_cobrado, data_hora")
      .eq("status", "realizado")
      .gte("data_hora", start.toISOString())
      .lt("data_hora", end.toISOString()),
  ]);

  if (lancamentosResult.error) {
    console.error(
      "getRelatoriosData: falha ao buscar lancamentos",
      lancamentosResult.error
    );
  }
  if (agendamentosResult.error) {
    console.error(
      "getRelatoriosData: falha ao buscar agendamentos",
      agendamentosResult.error
    );
  }

  const lancamentos: LancamentoRow[] = lancamentosResult.data ?? [];
  const agendamentos = agendamentosResult.data ?? [];

  const receitaTotal = sumByTipo(lancamentos, "receita");
  const despesaTotal = sumByTipo(lancamentos, "despesa");
  const lucroLiquido = receitaTotal - despesaTotal;
  const margemLucro = receitaTotal > 0 ? (lucroLiquido / receitaTotal) * 100 : null;

  const consultasRealizadas = agendamentos.length;
  const valoresCobrados = agendamentos
    .map((agendamento) => agendamento.valor_cobrado)
    .filter((valor): valor is number => valor !== null)
    .map(Number);
  const ticketMedio =
    valoresCobrados.length > 0
      ? valoresCobrados.reduce((sum, valor) => sum + valor, 0) /
        valoresCobrados.length
      : null;

  const chartData: RelatoriosChartPoint[] = months.map((monthDate) => {
    const monthKey = `${monthDate.getUTCFullYear()}-${pad(
      monthDate.getUTCMonth() + 1
    )}`;
    const monthLancamentos = lancamentos.filter(
      (row) => row.data_lancamento.slice(0, 7) === monthKey
    );
    return {
      month: monthNameBR(monthDate.getUTCMonth()).slice(0, 3),
      receita: sumByTipo(monthLancamentos, "receita"),
      despesa: sumByTipo(monthLancamentos, "despesa"),
    };
  });

  const categoriaTotals = new Map<string, number>();
  for (const lancamento of lancamentos) {
    if (lancamento.tipo !== "receita") continue;
    categoriaTotals.set(
      lancamento.categoria,
      (categoriaTotals.get(lancamento.categoria) ?? 0) + Number(lancamento.valor)
    );
  }
  const categoriaData: RelatoriosCategoriaTotal[] = Array.from(
    categoriaTotals.entries()
  )
    .map(([categoria, total]) => ({ categoria, total }))
    .sort((a, b) => b.total - a.total);

  return {
    receitaTotal,
    despesaTotal,
    lucroLiquido,
    margemLucro,
    consultasRealizadas,
    ticketMedio,
    chartData,
    categoriaData,
  };
}
