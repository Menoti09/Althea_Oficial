import { createClient } from "@/lib/supabase/server";
import type { DashboardData, Lancamento, MonthlyTotal } from "@/types/dashboard";

const MONTH_LABELS = [
  "Jan",
  "Fev",
  "Mar",
  "Abr",
  "Mai",
  "Jun",
  "Jul",
  "Ago",
  "Set",
  "Out",
  "Nov",
  "Dez",
];

function monthBoundary(monthsAgo: number): Date {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - monthsAgo, 1));
}

function toISODate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function calculateVariation(current: number, previous: number): number | null {
  if (previous === 0) return null;
  return ((current - previous) / previous) * 100;
}

interface LancamentoValorRow {
  tipo: string;
  valor: number;
}

function sumByTipo(rows: LancamentoValorRow[] | null, tipo: string): number {
  if (!rows) return 0;
  return rows.reduce(
    (sum, row) => (row.tipo === tipo ? sum + Number(row.valor) : sum),
    0
  );
}

function buildChartData(
  rows: (LancamentoValorRow & { data_lancamento: string })[] | null
): MonthlyTotal[] {
  const buckets = new Map<string, { receita: number; despesa: number }>();

  for (let i = 5; i >= 0; i--) {
    const boundary = monthBoundary(i);
    const key = `${boundary.getUTCFullYear()}-${String(
      boundary.getUTCMonth() + 1
    ).padStart(2, "0")}`;
    buckets.set(key, { receita: 0, despesa: 0 });
  }

  for (const row of rows ?? []) {
    const rowDate = new Date(row.data_lancamento);
    const key = `${rowDate.getUTCFullYear()}-${String(
      rowDate.getUTCMonth() + 1
    ).padStart(2, "0")}`;
    const bucket = buckets.get(key);
    if (!bucket) continue;

    if (row.tipo === "receita") {
      bucket.receita += Number(row.valor);
    } else if (row.tipo === "despesa") {
      bucket.despesa += Number(row.valor);
    }
  }

  return Array.from(buckets.entries()).map(([key, totals]) => {
    const monthIndex = Number(key.split("-")[1]) - 1;
    return {
      month: MONTH_LABELS[monthIndex],
      receita: totals.receita,
      despesa: totals.despesa,
    };
  });
}

export async function getDashboardData(): Promise<DashboardData> {
  const supabase = createClient();

  const currentMonthStart = monthBoundary(0);
  const nextMonthStart = monthBoundary(-1);
  const previousMonthStart = monthBoundary(1);
  const sixMonthsAgoStart = monthBoundary(5);

  const [
    totalLancamentosResult,
    totalAgendamentosResult,
    currentMonthResult,
    previousMonthResult,
    last6MonthsResult,
    recentResult,
    consultasAtuaisResult,
    consultasAnterioresResult,
  ] = await Promise.all([
    supabase.from("lancamentos").select("id", { count: "exact", head: true }),
    supabase.from("agendamentos").select("id", { count: "exact", head: true }),
    supabase
      .from("lancamentos")
      .select("tipo, valor")
      .gte("data_lancamento", toISODate(currentMonthStart))
      .lt("data_lancamento", toISODate(nextMonthStart)),
    supabase
      .from("lancamentos")
      .select("tipo, valor")
      .gte("data_lancamento", toISODate(previousMonthStart))
      .lt("data_lancamento", toISODate(currentMonthStart)),
    supabase
      .from("lancamentos")
      .select("tipo, valor, data_lancamento")
      .gte("data_lancamento", toISODate(sixMonthsAgoStart))
      .lt("data_lancamento", toISODate(nextMonthStart)),
    supabase
      .from("lancamentos")
      .select("id, tipo, categoria, descricao, valor, data_lancamento")
      .order("data_lancamento", { ascending: false })
      .limit(5),
    supabase
      .from("agendamentos")
      .select("id", { count: "exact", head: true })
      .eq("status", "realizado")
      .gte("data_hora", currentMonthStart.toISOString())
      .lt("data_hora", nextMonthStart.toISOString()),
    supabase
      .from("agendamentos")
      .select("id", { count: "exact", head: true })
      .eq("status", "realizado")
      .gte("data_hora", previousMonthStart.toISOString())
      .lt("data_hora", currentMonthStart.toISOString()),
  ]);

  const receitaAtual = sumByTipo(currentMonthResult.data, "receita");
  const despesaAtual = sumByTipo(currentMonthResult.data, "despesa");
  const receitaAnterior = sumByTipo(previousMonthResult.data, "receita");
  const despesaAnterior = sumByTipo(previousMonthResult.data, "despesa");

  const lucroAtual = receitaAtual - despesaAtual;
  const lucroAnterior = receitaAnterior - despesaAnterior;

  const consultasAtuais = consultasAtuaisResult.count ?? 0;
  const consultasAnteriores = consultasAnterioresResult.count ?? 0;

  const recentLancamentos: Lancamento[] = (recentResult.data ?? []).map((row) => ({
    id: row.id,
    tipo: row.tipo,
    categoria: row.categoria,
    descricao: row.descricao,
    valor: Number(row.valor),
    data: row.data_lancamento,
  }));

  const hasData =
    (totalLancamentosResult.count ?? 0) > 0 ||
    (totalAgendamentosResult.count ?? 0) > 0;

  return {
    hasData,
    receitaMes: {
      value: receitaAtual,
      variation: calculateVariation(receitaAtual, receitaAnterior),
    },
    despesasMes: {
      value: despesaAtual,
      variation: calculateVariation(despesaAtual, despesaAnterior),
    },
    lucroLiquido: {
      value: lucroAtual,
      variation: calculateVariation(lucroAtual, lucroAnterior),
    },
    consultasRealizadas: {
      value: consultasAtuais,
      variation: calculateVariation(consultasAtuais, consultasAnteriores),
    },
    chartData: buildChartData(last6MonthsResult.data),
    recentLancamentos,
  };
}
