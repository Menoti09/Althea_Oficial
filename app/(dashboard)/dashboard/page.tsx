import { CalendarCheck, DollarSign, Inbox, TrendingDown, TrendingUp } from "lucide-react";
import { SummaryCard } from "@/components/dashboard/summary-card";
import { RevenueExpenseChart } from "@/components/dashboard/revenue-expense-chart";
import { RecentTransactions } from "@/components/dashboard/recent-transactions";
import { LeakRadar } from "@/components/dashboard/leak-radar";
import { AiInsights } from "@/components/dashboard/ai-insights";
import { EmptyState } from "@/components/dashboard/empty-state";
import { getDashboardData } from "@/lib/dashboard/get-dashboard-data";
import { getAiContextData } from "@/lib/ai/get-ai-context-data";
import { formatCurrency, formatNumber } from "@/lib/format";

export default async function DashboardPage() {
  const [data, aiContext] = await Promise.all([
    getDashboardData(),
    getAiContextData(),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold text-navy">Dashboard</h1>

      {!data.hasData ? (
        <EmptyState
          icon={Inbox}
          title="Ainda não há dados financeiros"
          description="Registre seu primeiro lançamento para começar a ver receita, despesas e lucro em tempo real."
          actionLabel="Adicionar lançamento"
          actionHref="/financeiro"
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <SummaryCard
              label="Receita do mês"
              value={formatCurrency(data.receitaMes.value)}
              variation={data.receitaMes.variation}
              icon={DollarSign}
            />
            <SummaryCard
              label="Despesas do mês"
              value={formatCurrency(data.despesasMes.value)}
              variation={data.despesasMes.variation}
              icon={TrendingDown}
              invert
            />
            <SummaryCard
              label="Lucro líquido"
              value={formatCurrency(data.lucroLiquido.value)}
              variation={data.lucroLiquido.variation}
              icon={TrendingUp}
            />
            <SummaryCard
              label="Consultas realizadas"
              value={formatNumber(data.consultasRealizadas.value)}
              variation={data.consultasRealizadas.variation}
              icon={CalendarCheck}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm lg:col-span-2">
              <h2 className="mb-4 text-base font-semibold text-navy">
                Receita x Despesa — últimos 6 meses
              </h2>
              <RevenueExpenseChart data={data.chartData} />
            </div>

            <div className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm">
              <h2 className="mb-2 text-base font-semibold text-navy">
                Últimos lançamentos
              </h2>
              <RecentTransactions lancamentos={data.recentLancamentos} />
            </div>
          </div>
        </>
      )}

      <LeakRadar />

      {data.hasData && <AiInsights data={aiContext} />}
    </div>
  );
}
