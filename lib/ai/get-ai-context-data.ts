import { createClient } from "@/lib/supabase/server";
import { monthNameBR } from "@/lib/format";
import type { AiContextData } from "@/types/ai-insights";

function daysAgo(days: number): Date {
  const now = new Date();
  return new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
}

function daysAhead(days: number): Date {
  const now = new Date();
  return new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
}

function toISODate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function monthBoundary(monthsAgo: number): Date {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - monthsAgo, 1));
}

interface LancamentoValorRow {
  tipo: string;
  valor: number;
}

interface LancamentoCategoriaRow extends LancamentoValorRow {
  categoria: string;
  data_lancamento: string;
}

function sumByTipo(rows: LancamentoValorRow[], tipo: string): number {
  return rows.reduce(
    (sum, row) => (row.tipo === tipo ? sum + Number(row.valor) : sum),
    0
  );
}

function groupByCategoria(
  rows: LancamentoCategoriaRow[]
): { categoria: string; tipo: string; total: number }[] {
  const totals = new Map<string, { categoria: string; tipo: string; total: number }>();

  for (const row of rows) {
    const key = `${row.categoria}::${row.tipo}`;
    const existing = totals.get(key);
    if (existing) {
      existing.total += Number(row.valor);
    } else {
      totals.set(key, { categoria: row.categoria, tipo: row.tipo, total: Number(row.valor) });
    }
  }

  return Array.from(totals.values());
}

/**
 * Agrega os dados que alimentam as 3 análises de IA do Dashboard — só
 * números e categorias, nunca nome/telefone/email de paciente.
 */
export async function getAiContextData(): Promise<AiContextData> {
  const supabase = createClient();

  const now = new Date();
  const last60Start = daysAgo(60);
  const last30StartISO = toISODate(daysAgo(30));
  const next30End = daysAhead(30);

  const currentMonthStart = monthBoundary(0);
  const nextMonthStart = monthBoundary(-1);
  const previousMonthStart = monthBoundary(1);

  const [
    last60LancamentosResult,
    currentMonthLancamentosResult,
    previousMonthLancamentosResult,
    consultasRealizadasResult,
    confirmadosProximos30Result,
  ] = await Promise.all([
    supabase
      .from("lancamentos")
      .select("tipo, categoria, valor, data_lancamento")
      .gte("data_lancamento", toISODate(last60Start)),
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
      .from("agendamentos")
      .select("id", { count: "exact", head: true })
      .eq("status", "realizado")
      .gte("data_hora", currentMonthStart.toISOString())
      .lt("data_hora", nextMonthStart.toISOString()),
    supabase
      .from("agendamentos")
      .select("valor_cobrado")
      .eq("status", "confirmado")
      .gte("data_hora", now.toISOString())
      .lt("data_hora", next30End.toISOString()),
  ]);

  if (last60LancamentosResult.error) {
    console.error(
      "getAiContextData: falha ao buscar lancamentos (60d)",
      last60LancamentosResult.error
    );
  }
  if (currentMonthLancamentosResult.error || previousMonthLancamentosResult.error) {
    console.error(
      "getAiContextData: falha ao buscar lancamentos do mês",
      currentMonthLancamentosResult.error ?? previousMonthLancamentosResult.error
    );
  }
  if (consultasRealizadasResult.error) {
    console.error(
      "getAiContextData: falha ao contar consultas realizadas",
      consultasRealizadasResult.error
    );
  }
  if (confirmadosProximos30Result.error) {
    console.error(
      "getAiContextData: falha ao buscar agendamentos confirmados",
      confirmadosProximos30Result.error
    );
  }

  const last60Lancamentos: LancamentoCategoriaRow[] = last60LancamentosResult.data ?? [];
  const ultimos30 = last60Lancamentos.filter(
    (row) => row.data_lancamento >= last30StartISO
  );
  const anteriores30 = last60Lancamentos.filter(
    (row) => row.data_lancamento < last30StartISO
  );

  const receitaUltimos30Dias = sumByTipo(ultimos30, "receita");
  const despesaUltimos30Dias = sumByTipo(ultimos30, "despesa");
  const receitaAnteriores30Dias = sumByTipo(anteriores30, "receita");
  const despesaAnteriores30Dias = sumByTipo(anteriores30, "despesa");

  const currentMonthLancamentos: LancamentoValorRow[] =
    currentMonthLancamentosResult.data ?? [];
  const previousMonthLancamentos: LancamentoValorRow[] =
    previousMonthLancamentosResult.data ?? [];

  const receitaMesAtual = sumByTipo(currentMonthLancamentos, "receita");
  const despesaMesAtual = sumByTipo(currentMonthLancamentos, "despesa");
  const receitaMesAnterior = sumByTipo(previousMonthLancamentos, "receita");
  const despesaMesAnterior = sumByTipo(previousMonthLancamentos, "despesa");

  const confirmadosProximos30 = confirmadosProximos30Result.data ?? [];
  const receitaConfirmadaProximos30Dias = confirmadosProximos30.reduce(
    (sum, row) => sum + (row.valor_cobrado !== null ? Number(row.valor_cobrado) : 0),
    0
  );

  const saldoLiquidoUltimos30Dias = receitaUltimos30Dias - despesaUltimos30Dias;
  const mediaReceitaDiaria30d = receitaUltimos30Dias / 30;
  const mediaDespesaDiaria30d = despesaUltimos30Dias / 30;

  // Projeção determinística — a IA só recebe esse número pronto e explica,
  // nunca inventa o cálculo (LLM não é confiável pra aritmética financeira).
  const saldoProjetado30Dias =
    saldoLiquidoUltimos30Dias + receitaConfirmadaProximos30Dias - mediaDespesaDiaria30d * 30;

  return {
    radar: {
      categoriasUltimos30Dias: groupByCategoria(ultimos30),
      categoriasAnteriores30Dias: groupByCategoria(anteriores30),
      receitaUltimos30Dias,
      receitaAnteriores30Dias,
      despesaUltimos30Dias,
      despesaAnteriores30Dias,
    },
    resumo: {
      mesReferencia: `${monthNameBR(currentMonthStart.getUTCMonth())} de ${currentMonthStart.getUTCFullYear()}`,
      receitaMesAtual,
      despesaMesAtual,
      lucroMesAtual: receitaMesAtual - despesaMesAtual,
      receitaMesAnterior,
      despesaMesAnterior,
      consultasRealizadasMesAtual: consultasRealizadasResult.count ?? 0,
    },
    previsao: {
      saldoLiquidoUltimos30Dias,
      mediaReceitaDiaria30d,
      mediaDespesaDiaria30d,
      receitaConfirmadaProximos30Dias,
      quantidadeAgendamentosConfirmadosProximos30Dias: confirmadosProximos30.length,
      saldoProjetado30Dias,
    },
  };
}
