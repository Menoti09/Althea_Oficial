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
import { PERIODO_OPTIONS, type PeriodoFiltro } from "@/lib/calculos";
import { formatCurrency, formatNumber } from "@/lib/format";
import { getMessages } from "@/lib/i18n/server";
import { moduloDaPagina } from "@/lib/navegacao";
import { exigirModulo } from "@/lib/auth/permissoes";

interface RelatoriosPageProps {
  searchParams: { periodo?: string | string[]; modulo?: string | string[] };
}

function resolvePeriodo(value: string | string[] | undefined): PeriodoFiltro {
  const raw = Array.isArray(value) ? value[0] : value;
  const match = PERIODO_OPTIONS.find((option) => option.value === raw);
  return match ? match.value : "este_mes";
}

export default async function RelatoriosPage({
  searchParams,
}: RelatoriosPageProps) {
  const messages = getMessages();
  const t = messages.relatorios;
  const nav = messages.shell.nav;
  const emCategorias = moduloDaPagina("/relatorios", searchParams.modulo) === "categorias";
  await exigirModulo(emCategorias ? "categorias" : "resultados");
  const periodo = resolvePeriodo(searchParams.periodo);
  const data = await getRelatoriosData(periodo);

  const hasData =
    data.receitaTotal > 0 || data.despesaTotal > 0 || data.consultasRealizadas > 0;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-extrabold tracking-tight text-ink">
          {emCategorias ? nav.modulos.categorias : nav.modulos.resultados}
        </h1>
        <PeriodoFilter periodoAtual={periodo} />
      </div>

      {!hasData ? (
        <EmptyState
          icon={BarChart3}
          title={t.vazioTitulo}
          description={t.vazioTexto}
          actionLabel={t.irFinanceiro}
          actionHref="/financeiro"
        />
      ) : emCategorias ? (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-5">
          <div className="glass-card rounded-2xl p-5 shadow-panel xl:col-span-2">
            <h2 className="mb-2 text-[15px] font-extrabold text-ink">{t.porCategoria}</h2>
            <CategoriaPieChart data={data.categoriaData} altura={380} />
          </div>

          <div className="glass-card overflow-hidden rounded-2xl shadow-panel xl:col-span-3">
            <div className="border-b border-neutral-100 px-5 py-4">
              <h2 className="text-[15px] font-extrabold text-ink">{t.topCategorias}</h2>
            </div>
            <TopCategoriasTable data={data.categoriaData} totalReceita={data.receitaTotal} />
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <KpiCard label={t.receitaTotal} value={formatCurrency(data.receitaTotal)} icon={DollarSign} tone="green" />
            <KpiCard label={t.despesaTotal} value={formatCurrency(data.despesaTotal)} icon={TrendingDown} tone="red" />
            <KpiCard
              label={t.lucroLiquido}
              value={formatCurrency(data.lucroLiquido)}
              icon={TrendingUp}
              tone={data.lucroLiquido >= 0 ? "green" : "red"}
            />
            <KpiCard
              label={t.margemLucro}
              value={data.margemLucro === null ? "—" : `${data.margemLucro.toFixed(1)}%`}
              icon={Percent}
              tone="amber"
            />
            <KpiCard label={t.consultas} value={formatNumber(data.consultasRealizadas)} icon={CalendarCheck} tone="navy" />
            <KpiCard
              label={t.ticketMedio}
              value={data.ticketMedio === null ? "—" : formatCurrency(data.ticketMedio)}
              icon={Receipt}
              tone="navy"
            />
          </div>

          <div className="glass-card rounded-2xl p-5 shadow-panel">
            <h2 className="mb-4 text-[15px] font-extrabold text-ink">{t.receitaDespesa}</h2>
            <RevenueExpenseLineChart data={data.chartData} altura={360} />
          </div>
        </>
      )}
    </div>
  );
}
