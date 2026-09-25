import { createClient } from "@/lib/supabase/server";
import { getPeriodRange, type PeriodoFiltro } from "@/lib/calculos";
import { getLancamentosDoPeriodo } from "@/lib/lancamentos/queries";
import {
  sumByTipo,
  agruparPorMes,
  agruparPorCategoria,
} from "@/lib/lancamentos/agregacoes";

export interface RelatoriosChartPoint {
  month: string;
  monthIndex: number;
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

export async function getRelatoriosData(
  periodo: PeriodoFiltro
): Promise<RelatoriosData> {
  const supabase = createClient();
  const { start, end, months } = getPeriodRange(periodo);

  const [lancamentos, agendamentosResult] = await Promise.all([
    getLancamentosDoPeriodo(start, end),
    supabase
      .from("agendamentos")
      .select("id, valor_cobrado, data_hora")
      .eq("status", "realizado")
      .gte("data_hora", start.toISOString())
      .lt("data_hora", end.toISOString()),
  ]);

  if (agendamentosResult.error) {
    console.error(
      "getRelatoriosData: falha ao buscar agendamentos",
      agendamentosResult.error
    );
  }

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

  const chartData = agruparPorMes(lancamentos, months);
  const categoriaData = agruparPorCategoria(lancamentos);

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
