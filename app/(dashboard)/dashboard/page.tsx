import Link from "next/link";
import {
  CalendarCheck,
  DollarSign,
  Settings,
  Sparkles,
  Stethoscope,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { SummaryCard } from "@/components/dashboard/summary-card";
import { RevenueExpenseChart } from "@/components/dashboard/revenue-expense-chart";
import { RecentTransactions } from "@/components/dashboard/recent-transactions";
import { AiInsights } from "@/components/dashboard/ai-insights";
import { getDashboardData } from "@/lib/dashboard/get-dashboard-data";
import { getAiContextData } from "@/lib/ai/get-ai-context-data";
import { formatCurrency, formatNumber } from "@/lib/format";

const PRIMEIROS_PASSOS = [
  {
    numero: 1,
    icon: Settings,
    titulo: "Configure o custo fixo",
    descricao: "Aluguel, folha, contador e outras despesas fixas da clínica.",
    href: "/configuracoes",
  },
  {
    numero: 2,
    icon: Stethoscope,
    titulo: "Cadastre procedimentos",
    descricao: "Preço, duração e custos de cada procedimento que a clínica realiza.",
    href: "/procedimentos",
  },
  {
    numero: 3,
    icon: Wallet,
    titulo: "Registre lançamentos",
    descricao: "Receitas e despesas do dia a dia para começar a ver o financeiro real.",
    href: "/financeiro",
  },
] as const;

export default async function DashboardPage() {
  const [data, aiContext] = await Promise.all([
    getDashboardData(),
    getAiContextData(),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold text-navy">Dashboard</h1>

      {!data.hasData ? (
        <div className="rounded-xl border border-dashed border-neutral-300 bg-white px-6 py-10">
          <div className="mx-auto max-w-2xl text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-navy/5">
              <Sparkles className="h-6 w-6 text-navy" strokeWidth={1.75} />
            </div>
            <h2 className="mt-4 text-lg font-semibold text-navy">
              Bem-vindo à Althea
            </h2>
            <p className="mt-1 text-sm text-neutral-500">
              Sua clínica ainda não tem dados. Siga os passos abaixo para começar
              a ver receita, custo real e margem em tempo real.
            </p>
          </div>

          <div className="mx-auto mt-6 grid max-w-2xl grid-cols-1 gap-4 sm:grid-cols-3">
            {PRIMEIROS_PASSOS.map((passo) => (
              <Link
                key={passo.numero}
                href={passo.href}
                className="flex flex-col gap-2 rounded-lg border border-neutral-200 p-4 text-left transition-colors hover:border-green hover:bg-green/5"
              >
                <div className="flex items-center gap-2">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-navy/5 text-xs font-semibold text-navy">
                    {passo.numero}
                  </span>
                  <passo.icon className="h-4 w-4 text-green" strokeWidth={1.75} />
                </div>
                <h3 className="text-sm font-semibold text-navy">{passo.titulo}</h3>
                <p className="text-xs text-neutral-500">{passo.descricao}</p>
              </Link>
            ))}
          </div>
        </div>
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

      {data.hasData && <AiInsights data={aiContext} />}
    </div>
  );
}
