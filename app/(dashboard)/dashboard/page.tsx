import Link from "next/link";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  CalendarCheck,
  Coins,
  CreditCard,
  DollarSign,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { EmptyState } from "@/components/dashboard/empty-state";
import { SummaryCard } from "@/components/dashboard/summary-card";
import { RevenueExpenseChart } from "@/components/dashboard/revenue-expense-chart";
import { RecentTransactions } from "@/components/dashboard/recent-transactions";
import { PrimeirosPassos } from "@/components/dashboard/primeiros-passos";
import { getDashboardData } from "@/lib/dashboard/get-dashboard-data";
import { formatCurrency, formatNumber, formatVariation } from "@/lib/format";
import { cn } from "@/lib/utils";
import { getClinicaId } from "@/lib/auth/get-clinica";
import { exigirModulo } from "@/lib/auth/permissoes";
import { podeAcessar } from "@/lib/permissoes";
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
  const perfil = await exigirModulo("visaoGeral");
  const t = getMessages().dashboard;
  const locale = getLocale();
  const clinicaId = await getClinicaId();
  // Em paralelo: uma espera a menos até o banco a cada abertura do dashboard.
  const [data, motorContexto] = await Promise.all([getDashboardData(), getMotorContext(clinicaId)]);
  const alertas = executarRegras(motorContexto);

  const hero = t.heroCaixaPartes(
    saudacao(t.saudacao),
    data.lucroLiquido.variation !== null && data.lucroLiquido.variation >= 0
  );

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-[28px] font-extrabold tracking-tight text-ink">{t.titulo}</h1>
        <p className="mt-0.5 text-[13px] font-medium text-blue">
          {new Date().toLocaleDateString(HTML_LANG[locale], {
            weekday: "long",
            day: "numeric",
            month: "long",
            timeZone: "America/Sao_Paulo",
          })}
        </p>
      </div>

      {!data.hasData ? (
        // Configurar a clínica (custos, procedimentos) é tarefa do gestor: o
        // funcionário nunca vê o passo a passo de cadastro.
        perfil.papel === "gestor" ? (
          <PrimeirosPassos status={data.primeirosPassos} />
        ) : (
          <EmptyState icon={Wallet} title={t.semDadosEquipe.titulo} description={t.semDadosEquipe.texto} />
        )
      ) : (
        <>
          {/* Hero: saudação + destaque de lucro */}
          <div className="hero-navy relative flex items-center justify-between gap-6 overflow-hidden rounded-[22px] px-8 py-7 text-white">
            <div className="relative max-w-2xl">
              <h2 className="text-[24px] font-extrabold leading-snug tracking-tight sm:text-[30px]">
                {hero.inicio}
                <span className="text-[#45d6a0]">{hero.destaque}</span>
              </h2>
              <p className="mt-2 text-[14px] leading-relaxed text-white/75">
                {data.lucroLiquido.variation !== null
                  ? t.heroVariacao(data.lucroLiquido.variation)
                  : t.heroSemComparativo}
              </p>
            </div>
            <div className="relative hidden min-w-[260px] rounded-2xl border border-[#45d6a0]/35 bg-navy-deep/60 px-5 py-4 shadow-[inset_0_1px_0_rgb(255_255_255/0.08)] backdrop-blur-md sm:block">
              <div className="flex items-center gap-2.5">
                <div className="chip-tint tint-green flex h-9 w-9 items-center justify-center rounded-xl">
                  <Coins className="h-[18px] w-[18px]" strokeWidth={2.2} />
                </div>
                <p className="text-[13px] font-semibold text-white/80">{t.lucroDoMes}</p>
              </div>
              <p className="mt-2 text-[34px] font-extrabold tracking-tight tabular-nums">
                {formatCurrency(data.lucroLiquido.value)}
              </p>
              {data.lucroLiquido.variation !== null && (
                <p
                  className={cn(
                    "mt-1 flex items-center gap-1 text-xs font-bold",
                    data.lucroLiquido.variation >= 0 ? "text-[#45d6a0]" : "text-[#f2727f]"
                  )}
                >
                  {data.lucroLiquido.variation >= 0 ? (
                    <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2.6} />
                  ) : (
                    <ArrowDownRight className="h-3.5 w-3.5" strokeWidth={2.6} />
                  )}
                  {formatVariation(data.lucroLiquido.variation)} {t.vsMesAnterior}
                </p>
              )}
            </div>
          </div>

          {alertas.length > 0 && podeAcessar(perfil, "radar") && (
            <Link
              href="/ia"
              className="aviso-critico group flex items-center justify-between gap-3 rounded-2xl px-5 py-3.5 text-sm transition-transform hover:-translate-y-px"
            >
              <span className="flex items-center gap-3 font-bold text-ink">
                <span className="chip-tint tint-alert flex h-8 w-8 items-center justify-center rounded-lg">
                  <AlertTriangle className="h-4 w-4" strokeWidth={2.4} />
                </span>
                {t.alertasAtivos(alertas.length)}
              </span>
              <span className="font-bold text-alert">{t.verDetalhes}</span>
            </Link>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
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
              icon={CreditCard}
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

          <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
            <div className="glass-card rounded-2xl p-5 shadow-panel xl:col-span-2">
              <h2 className="mb-4 text-[15px] font-extrabold text-ink">{t.grafico}</h2>
              <RevenueExpenseChart data={data.chartData} />
            </div>

            <div className="glass-card rounded-2xl p-5 shadow-panel">
              <h2 className="mb-2 text-[15px] font-extrabold text-ink">{t.ultimosLancamentos}</h2>
              <RecentTransactions lancamentos={data.recentLancamentos} />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
