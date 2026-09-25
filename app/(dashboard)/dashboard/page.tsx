import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  CalendarCheck,
  DollarSign,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { SummaryCard } from "@/components/dashboard/summary-card";
import { RevenueExpenseChart } from "@/components/dashboard/revenue-expense-chart";
import { RecentTransactions } from "@/components/dashboard/recent-transactions";
import { PrimeirosPassos } from "@/components/dashboard/primeiros-passos";
import { getDashboardData } from "@/lib/dashboard/get-dashboard-data";
import { formatCurrency, formatNumber } from "@/lib/format";
import { getClinicaId } from "@/lib/auth/get-clinica";
import { getMotorContext } from "@/lib/motor/contexto";
import { executarRegras } from "@/lib/motor/executar";
import { getLocale, getMessages } from "@/lib/i18n/server";
import { HTML_LANG } from "@/lib/i18n/config";

function saudacao(t: { manha: string; tarde: string; noite: string }): string {
  // Horário de Brasília — o servidor (Vercel) roda em UTC, 3h à frente.
  const hora =
    Number(
      new Intl.DateTimeFormat("en-US", {
        hour: "numeric",
        hourCycle: "h23",
        timeZone: "America/Sao_Paulo",
      }).format(new Date())
    ) % 24;
  if (hora < 12) return t.manha;
  if (hora < 18) return t.tarde;
  return t.noite;
}

export default async function DashboardPage() {
  const t = getMessages().dashboard;
  const locale = getLocale();
  const data = await getDashboardData();

  const clinicaId = await getClinicaId();
  const motorContexto = await getMotorContext(clinicaId);
  const alertas = executarRegras(motorContexto);

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-xl font-extrabold tracking-tight text-ink">{t.titulo}</h1>
        <p className="mt-0.5 text-[12.5px] text-neutral-400">
          {new Date().toLocaleDateString(HTML_LANG[locale], {
            weekday: "long",
            day: "numeric",
            month: "long",
            timeZone: "America/Sao_Paulo",
          })}
        </p>
      </div>

      {!data.hasData ? (
        <PrimeirosPassos status={data.primeirosPassos} />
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
                {t.heroCaixa(
                  saudacao(t.saudacao),
                  data.lucroLiquido.variation !== null && data.lucroLiquido.variation >= 0
                )}
              </h2>
              <p className="mt-2 text-[13.5px] leading-relaxed text-white/72">
                {data.lucroLiquido.variation !== null
                  ? t.heroVariacao(data.lucroLiquido.variation)
                  : t.heroSemComparativo}
              </p>
            </div>
            <div className="relative hidden min-w-[220px] rounded-2xl border border-white/18 bg-navy-deep/80 px-5 py-4 sm:block">
              <p className="text-xs font-semibold text-white/70">{t.lucroDoMes}</p>
              <p className="mt-1.5 text-[26px] font-extrabold">
                {formatCurrency(data.lucroLiquido.value)}
              </p>
              {data.lucroLiquido.variation !== null && (
                <p className="mt-1.5 flex items-center gap-1 text-xs font-bold text-[#8be6bd]">
                  <ArrowUpRight className="h-3 w-3" strokeWidth={2.6} />
                  {formatCurrency(0).startsWith("-") ? "" : "+"}
                  {data.lucroLiquido.variation.toFixed(1).replace(".", locale === "en" ? "." : ",")}% {t.vsMesAnterior}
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
                {t.alertasAtivos(alertas.length)}
              </span>
              <span className="font-bold text-ink">{t.verDetalhes}</span>
            </Link>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <SummaryCard
              label={t.receitaMes}
              value={formatCurrency(data.receitaMes.value)}
              variation={data.receitaMes.variation}
              icon={DollarSign}
              tone="green"
            />
            <SummaryCard
              label={t.despesasMes}
              value={formatCurrency(data.despesasMes.value)}
              variation={data.despesasMes.variation}
              icon={TrendingDown}
              invert
              tone="red"
            />
            <SummaryCard
              label={t.lucroLiquido}
              value={formatCurrency(data.lucroLiquido.value)}
              variation={data.lucroLiquido.variation}
              icon={TrendingUp}
              tone="navy"
            />
            <SummaryCard
              label={t.consultas}
              value={formatNumber(data.consultasRealizadas.value)}
              variation={data.consultasRealizadas.variation}
              icon={CalendarCheck}
              tone="amber"
            />
          </div>

          <div className="rounded-2xl border border-neutral-200 bg-card p-5 shadow-panel">
            <h2 className="mb-4 text-[14.5px] font-extrabold text-ink">
              {t.grafico}
            </h2>
            <RevenueExpenseChart data={data.chartData} />
          </div>

          <div className="rounded-2xl border border-neutral-200 bg-card p-5 shadow-panel">
            <h2 className="mb-2 text-[14.5px] font-extrabold text-ink">
              {t.ultimosLancamentos}
            </h2>
            <RecentTransactions lancamentos={data.recentLancamentos} />
          </div>
        </>
      )}
    </div>
  );
}
