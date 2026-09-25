import { AlertTriangle, Landmark, TrendingUp } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getClinicaId, getAssinaturaStatus } from "@/lib/auth/get-clinica";
import { getLancamentosDoPeriodo } from "@/lib/lancamentos/queries";
import { sumByTipo } from "@/lib/lancamentos/agregacoes";
import { monthBoundary, estimarSimplesAnexoIII } from "@/lib/calculos";
import { formatCurrency, monthName } from "@/lib/format";
import { getLocale, getMessages } from "@/lib/i18n/server";
import { rich } from "@/lib/i18n/rich";
import { UpsellScreen } from "@/components/planos/upsell-screen";

export default async function TributarioPage() {
  const t = getMessages().tributario;
  const locale = getLocale();
  const assinatura = await getAssinaturaStatus();
  if (assinatura.planoEfetivo === "essencial") {
    return (
      <div className="flex flex-col gap-6">
        <h1 className="text-xl font-extrabold tracking-tight text-navy">{t.titulo}</h1>
        <UpsellScreen
          icon={Landmark}
          titulo={t.upsellTitulo}
          descricao={t.upsellTexto}
        />
      </div>
    );
  }

  const supabase = createClient();
  const clinicaId = await getClinicaId();

  const currentMonthStart = monthBoundary(0);
  const nextMonthStart = monthBoundary(-1);
  const doze_meses_atras = monthBoundary(11);

  const [{ data: clinicaRow, error: clinicaError }, lancamentosMesAtual, lancamentos12Meses] =
    await Promise.all([
      supabase.from("clinicas").select("regime_tributario").eq("id", clinicaId).single(),
      getLancamentosDoPeriodo(currentMonthStart, nextMonthStart),
      getLancamentosDoPeriodo(doze_meses_atras, nextMonthStart),
    ]);

  if (clinicaError) {
    console.error("TributarioPage: falha ao buscar clinica", clinicaError);
  }

  const regime = clinicaRow?.regime_tributario ?? null;

  const receitaMesAtual = sumByTipo(lancamentosMesAtual, "receita");
  const despesaMesAtual = sumByTipo(lancamentosMesAtual, "despesa");
  const rbt12 = sumByTipo(lancamentos12Meses, "receita");

  const estimativa = regime === "simples_nacional" ? estimarSimplesAnexoIII(rbt12) : null;
  const impostoEstimadoMes =
    estimativa !== null ? (receitaMesAtual * estimativa.aliquotaEfetivaPercent) / 100 : null;

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-xl font-extrabold tracking-tight text-navy">{t.titulo}</h1>
        <p className="mt-0.5 text-[12.5px] text-neutral-400">
          {t.subtitulo}
        </p>
      </div>

      <div className="flex items-start gap-3 rounded-2xl border border-amber/30 bg-amber/5 p-4">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber" strokeWidth={2} />
        <p className="text-sm text-navy">
          {rich(t.aviso)}
        </p>
      </div>

      {!regime ? (
        <div className="rounded-2xl border border-neutral-200 bg-white p-6 text-sm text-neutral-500 shadow-panel">
          {t.semRegime}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="flex flex-col gap-2 rounded-2xl border border-neutral-200 bg-white p-5 shadow-panel">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-navy/[0.06]">
                <Landmark className="h-4 w-4 text-navy" strokeWidth={2.2} />
              </div>
              <span className="text-xs font-semibold text-neutral-500">{t.regime}</span>
            </div>
            <p className="text-[23px] font-extrabold tracking-tight text-navy">
              {t.regimes[regime] ?? regime}
            </p>
            <p className="text-xs text-neutral-400">{t.regimeAjuda}</p>
          </div>

          <div className="flex flex-col gap-2 rounded-2xl border border-neutral-200 bg-white p-5 shadow-panel">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-green/10">
                <TrendingUp className="h-4 w-4 text-green-dark" strokeWidth={2.2} />
              </div>
              <span className="text-xs font-semibold text-neutral-500">
                {t.rbt12}
              </span>
            </div>
            <p className="text-[23px] font-extrabold tracking-tight text-navy tabular-nums">
              {formatCurrency(rbt12)}
            </p>
            <p className="text-xs text-neutral-400">
              {t.rbt12Ajuda}
            </p>
          </div>

          <div className="flex flex-col gap-2 rounded-2xl border border-neutral-200 bg-white p-5 shadow-panel">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-navy/[0.06]">
                <TrendingUp className="h-4 w-4 text-navy" strokeWidth={2.2} />
              </div>
              <span className="text-xs font-semibold text-neutral-500">
                {t.faturamentoDe(monthName(currentMonthStart.getUTCMonth(), locale))}
              </span>
            </div>
            <p className="text-[23px] font-extrabold tracking-tight text-navy tabular-nums">
              {formatCurrency(receitaMesAtual)}
            </p>
            <p className="text-xs text-neutral-400">
              {t.despesasMes(formatCurrency(despesaMesAtual))}
            </p>
          </div>
        </div>
      )}

      {regime === "simples_nacional" && (
        <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-panel">
          <h2 className="text-[14.5px] font-extrabold text-navy">
            {t.estimativaTitulo}
          </h2>
          <p className="mt-1 text-xs text-neutral-400">
            {t.estimativaAjuda}
          </p>

          {estimativa === null ? (
            <p className="mt-4 text-sm text-neutral-500">
              {rbt12 <= 0
                ? t.semFaturamento
                : t.acimaTeto}
            </p>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <p className="text-xs font-semibold text-neutral-500">{t.faixaAtual}</p>
                <p className="mt-1 text-lg font-bold text-navy">{t.faixa(estimativa.faixa.faixa)}</p>
                <p className="text-xs text-neutral-400">
                  {t.ateAno(formatCurrency(estimativa.faixa.tetoRbt12))}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-neutral-500">{t.aliquotaEfetiva}</p>
                <p className="mt-1 text-lg font-bold text-navy">
                  {estimativa.aliquotaEfetivaPercent.toFixed(2).replace(".", t.decimal)}%
                </p>
                <p className="text-xs text-neutral-400">
                  {t.nominal(estimativa.faixa.aliquotaNominal.toFixed(2).replace(".", t.decimal))}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-neutral-500">
                  {t.impostoMes}
                </p>
                <p className="mt-1 text-lg font-bold text-navy tabular-nums">
                  {impostoEstimadoMes !== null ? formatCurrency(impostoEstimadoMes) : "—"}
                </p>
                <p className="text-xs text-neutral-400">
                  {t.impostoAjuda}
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {regime === "lucro_presumido" && (
        <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-panel">
          <h2 className="text-[14.5px] font-extrabold text-navy">{t.regimes.lucro_presumido}</h2>
          <p className="mt-2 text-sm text-neutral-500">
            {t.presumidoTexto}
          </p>
        </div>
      )}
    </div>
  );
}
