import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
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
import { getDashboardData } from "@/lib/dashboard/get-dashboard-data";
import { formatCurrency, formatNumber } from "@/lib/format";
import { getClinicaId } from "@/lib/auth/get-clinica";
import { getMotorContext } from "@/lib/motor/contexto";
import { executarRegras } from "@/lib/motor/executar";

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

function saudacao(): string {
  const hora = new Date().getHours();
  if (hora < 12) return "Bom dia";
  if (hora < 18) return "Boa tarde";
  return "Boa noite";
}

export default async function DashboardPage() {
  const data = await getDashboardData();

  const clinicaId = await getClinicaId();
  const motorContexto = await getMotorContext(clinicaId);
  const alertas = executarRegras(motorContexto);

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-xl font-extrabold tracking-tight text-navy">Dashboard</h1>
        <p className="mt-0.5 text-[12.5px] text-neutral-400">
          {new Date().toLocaleDateString("pt-BR", {
            weekday: "long",
            day: "numeric",
            month: "long",
          })}
        </p>
      </div>

      {!data.hasData ? (
        <div className="rounded-2xl border border-dashed border-neutral-300 bg-white px-6 py-10">
          <div className="mx-auto max-w-2xl text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-navy/5">
              <Sparkles className="h-6 w-6 text-navy" strokeWidth={1.75} />
            </div>
            <h2 className="mt-4 text-lg font-semibold text-navy">
              Bem-vindo à Althea
            </h2>
            <p className="mt-1 text-sm text-neutral-500">
              Sua clínica ainda não tem dados. Siga os passos abaixo para começar a ver receita, custo real e margem em tempo real.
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
          {/* Hero: saudação + destaque de lucro, no estilo aprovado */}
          <div className="relative flex items-center justify-between gap-6 overflow-hidden rounded-[22px] bg-[linear-gradient(120deg,rgb(var(--navy-deep))_0%,rgb(var(--navy))_55%,#0a3d5c_100%)] px-8 py-7 text-white shadow-panel-lg">
            <div
              className="pointer-events-none absolute inset-0 opacity-60"
              style={{
                background:
                  "radial-gradient(120% 160% at 100% 0%, rgba(46,158,112,.55), transparent 60%)",
              }}
            />
            <div className="relative max-w-md">
              <h2 className="text-[22px] font-extrabold leading-snug tracking-tight sm:text-2xl">
                {saudacao()}. O caixa da clínica está{" "}
                {data.lucroLiquido.variation !== null && data.lucroLiquido.variation >= 0
                  ? "saudável"
                  : "pedindo atenção"}{" "}
                este mês.
              </h2>
              <p className="mt-2 text-[13.5px] leading-relaxed text-white/72">
                {data.lucroLiquido.variation !== null
                  ? `Lucro líquido ${data.lucroLiquido.variation >= 0 ? "acima" : "abaixo"} do mês anterior em ${Math.abs(data.lucroLiquido.variation).toFixed(1).replace(".", ",")}%.`
                  : "Ainda não há mês anterior completo para comparar."}
              </p>
            </div>
            <div className="relative hidden min-w-[220px] rounded-2xl border border-white/18 bg-navy-deep/80 px-5 py-4 sm:block">
              <p className="text-xs font-semibold text-white/70">Lucro líquido do mês</p>
              <p className="mt-1.5 text-[26px] font-extrabold">
                {formatCurrency(data.lucroLiquido.value)}
              </p>
              {data.lucroLiquido.variation !== null && (
                <p className="mt-1.5 flex items-center gap-1 text-xs font-bold text-[#8be6bd]">
                  <ArrowUpRight className="h-3 w-3" strokeWidth={2.6} />
                  {formatCurrency(0).startsWith("-") ? "" : "+"}
                  {data.lucroLiquido.variation.toFixed(1).replace(".", ",")}% vs mês anterior
                </p>
              )}
            </div>
          </div>

          {alertas.length > 0 && (
            <Link
              href="/ia"
              className="flex items-center justify-between rounded-2xl border border-red/20 bg-red/5 px-4 py-3 text-sm transition-colors hover:bg-red/10"
            >
              <span className="flex items-center gap-2 font-semibold text-neutral-800">
                <AlertTriangle className="h-4 w-4 text-red" strokeWidth={2} />
                {alertas.length} {alertas.length === 1 ? "alerta ativo" : "alertas ativos"} no
                Radar da IA
              </span>
              <span className="font-bold text-navy">Ver detalhes →</span>
            </Link>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <SummaryCard
              label="Receita do mês"
              value={formatCurrency(data.receitaMes.value)}
              variation={data.receitaMes.variation}
              icon={DollarSign}
              tone="green"
            />
            <SummaryCard
              label="Despesas do mês"
              value={formatCurrency(data.despesasMes.value)}
              variation={data.despesasMes.variation}
              icon={TrendingDown}
              invert
              tone="red"
            />
            <SummaryCard
              label="Lucro líquido"
              value={formatCurrency(data.lucroLiquido.value)}
              variation={data.lucroLiquido.variation}
              icon={TrendingUp}
              tone="navy"
            />
            <SummaryCard
              label="Consultas realizadas"
              value={formatNumber(data.consultasRealizadas.value)}
              variation={data.consultasRealizadas.variation}
              icon={CalendarCheck}
              tone="amber"
            />
          </div>

          <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-panel">
            <h2 className="mb-4 text-[14.5px] font-extrabold text-navy">
              Receita x Despesa – últimos 6 meses
            </h2>
            <RevenueExpenseChart data={data.chartData} />
          </div>

          <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-panel">
            <h2 className="mb-2 text-[14.5px] font-extrabold text-navy">
              Últimos lançamentos
            </h2>
            <RecentTransactions lancamentos={data.recentLancamentos} />
          </div>
        </>
      )}
    </div>
  );
}
