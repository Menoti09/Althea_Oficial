import {
  BarChart3,
  CalendarCheck,
  DollarSign,
  Percent,
  Receipt,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { PeriodoFilter } from "@/components/relatorios/periodo-filter";
import { KpiCard } from "@/components/relatorios/kpi-card";
import { RevenueExpenseLineChart } from "@/components/relatorios/revenue-expense-line-chart";
import { CategoriaPieChart } from "@/components/relatorios/categoria-pie-chart";
import { TopCategoriasTable } from "@/components/relatorios/top-categorias-table";
import { EmptyState } from "@/components/dashboard/empty-state";
import { getRelatoriosData } from "@/lib/relatorios/get-relatorios-data";
import { PERIODO_OPTIONS, type PeriodoFiltro } from "@/lib/relatorios/period";
import { formatCurrency, formatNumber } from "@/lib/format";

interface RelatoriosPageProps {
  searchParams: { periodo?: string | string[] };
}

function resolvePeriodo(value: string | string[] | undefined): PeriodoFiltro {
  const raw = Array.isArray(value) ? value[0] : value;
  const match = PERIODO_OPTIONS.find((option) => option.value === raw);
  return match ? match.value : "este_mes";
}

export default async function RelatoriosPage({
  searchParams,
}: RelatoriosPageProps) {
  const periodo = resolvePeriodo(searchParams.periodo);
  const data = await getRelatoriosData(periodo);

  const hasData =
    data.receitaTotal > 0 || data.despesaTotal > 0 || data.consultasRealizadas > 0;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold text-navy">Relatórios</h1>
        <PeriodoFilter periodoAtual={periodo} />
      </div>

      {!hasData ? (
        <EmptyState
          icon={BarChart3}
          title="Nenhum dado para este período"
          description="Os relatórios são calculados a partir dos lançamentos financeiros e agendamentos realizados. Registre lançamentos no Financeiro para começar a ver receita, despesa e margem."
          actionLabel="Ir para Financeiro"
          actionHref="/financeiro"
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <KpiCard
              label="Receita total"
              value={formatCurrency(data.receitaTotal)}
              icon={DollarSign}
            />
            <KpiCard
              label="Despesa total"
              value={formatCurrency(data.despesaTotal)}
              icon={TrendingDown}
            />
            <KpiCard
              label="Lucro líquido"
              value={formatCurrency(data.lucroLiquido)}
              icon={TrendingUp}
            />
            <KpiCard
              label="Margem de lucro"
              value={
                data.margemLucro === null ? "—" : `${data.margemLucro.toFixed(1)}%`
              }
              icon={Percent}
            />
            <KpiCard
              label="Consultas realizadas"
              value={formatNumber(data.consultasRealizadas)}
              icon={CalendarCheck}
            />
            <KpiCard
              label="Ticket médio"
              value={
                data.ticketMedio === null ? "—" : formatCurrency(data.ticketMedio)
              }
              icon={Receipt}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm lg:col-span-2">
              <h2 className="mb-4 text-base font-semibold text-navy">
                Receita x Despesa
              </h2>
              <RevenueExpenseLineChart data={data.chartData} />
            </div>

            <div className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm">
              <h2 className="mb-4 text-base font-semibold text-navy">
                Receita por categoria
              </h2>
              <CategoriaPieChart data={data.categoriaData} />
            </div>
          </div>

          <div className="rounded-xl border border-neutral-200 bg-white shadow-sm">
            <div className="border-b border-neutral-100 px-5 py-3">
              <h2 className="text-sm font-semibold text-navy">
                Top categorias por receita
              </h2>
            </div>
            <TopCategoriasTable
              data={data.categoriaData.slice(0, 5)}
              totalReceita={data.receitaTotal}
            />
          </div>
        </>
      )}
    </div>
  );
}
