import { createClient } from "@/lib/supabase/server";
import { calculateVariation, monthBoundary } from "@/lib/calculos";
import { getLancamentosDoPeriodo } from "@/lib/lancamentos/queries";
import { sumByTipo, agruparPorMes } from "@/lib/lancamentos/agregacoes";
import type { DashboardData, Lancamento } from "@/types/dashboard";

export async function getDashboardData(): Promise<DashboardData> {
  const supabase = createClient();

  const currentMonthStart = monthBoundary(0);
  const nextMonthStart = monthBoundary(-1);
  const previousMonthStart = monthBoundary(1);
  const sixMonthsAgoStart = monthBoundary(5);

  const [
    totalLancamentosResult,
    totalAgendamentosResult,
    currentMonthLancamentos,
    previousMonthLancamentos,
    last6MonthsLancamentos,
    recentResult,
    consultasAtuaisResult,
    consultasAnterioresResult,
    clinicaResult,
    totalProcedimentosResult,
  ] = await Promise.all([
    supabase.from("lancamentos").select("id", { count: "exact", head: true }),
    supabase.from("agendamentos").select("id", { count: "exact", head: true }),
    getLancamentosDoPeriodo(currentMonthStart, nextMonthStart),
    getLancamentosDoPeriodo(previousMonthStart, currentMonthStart),
    getLancamentosDoPeriodo(sixMonthsAgoStart, nextMonthStart),
    supabase
      .from("lancamentos")
      .select(
        "id, tipo, categoria, descricao, valor, data_lancamento, forma_pagamento, parcelas"
      )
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
    supabase.from("clinicas").select("custo_fixo_mensal").single(),
    supabase.from("procedimentos").select("id", { count: "exact", head: true }),
  ]);

  const receitaAtual = sumByTipo(currentMonthLancamentos, "receita");
  const despesaAtual = sumByTipo(currentMonthLancamentos, "despesa");
  const receitaAnterior = sumByTipo(previousMonthLancamentos, "receita");
  const despesaAnterior = sumByTipo(previousMonthLancamentos, "despesa");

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
    formaPagamento: row.forma_pagamento,
    parcelas: row.parcelas === null ? null : Number(row.parcelas),
  }));

  if (clinicaResult.error) {
    console.error(
      "getDashboardData: falha ao buscar clinica (custo fixo)",
      clinicaResult.error
    );
  }

  const hasData =
    (totalLancamentosResult.count ?? 0) > 0 ||
    (totalAgendamentosResult.count ?? 0) > 0;

  const primeirosPassos = {
    custoFixoConfigurado:
      clinicaResult.data != null && clinicaResult.data.custo_fixo_mensal !== null,
    procedimentosCadastrados: (totalProcedimentosResult.count ?? 0) > 0,
    lancamentosRegistrados: (totalLancamentosResult.count ?? 0) > 0,
  };

  const ultimosSeisMeses: Date[] = [];
  for (let i = 5; i >= 0; i--) {
    ultimosSeisMeses.push(monthBoundary(i));
  }

  return {
    hasData,
    primeirosPassos,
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
    chartData: agruparPorMes(last6MonthsLancamentos, ultimosSeisMeses),
    recentLancamentos,
  };
}
