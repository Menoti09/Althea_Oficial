import { AlertTriangle, Landmark, TrendingUp } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getClinicaId, getAssinaturaStatus } from "@/lib/auth/get-clinica";
import { getLancamentosDoPeriodo } from "@/lib/lancamentos/queries";
import { sumByTipo } from "@/lib/lancamentos/agregacoes";
import { monthBoundary, estimarSimplesAnexoIII } from "@/lib/calculos";
import { formatCurrency, monthNameBR } from "@/lib/format";
import { UpsellScreen } from "@/components/planos/upsell-screen";

const REGIME_LABEL: Record<string, string> = {
  simples_nacional: "Simples Nacional",
  lucro_presumido: "Lucro Presumido",
};

export default async function TributarioPage() {
  const assinatura = await getAssinaturaStatus();
  if (assinatura.planoEfetivo === "essencial") {
    return (
      <div className="flex flex-col gap-6">
        <h1 className="text-xl font-extrabold tracking-tight text-navy">Painel Tributário</h1>
        <UpsellScreen
          icon={Landmark}
          titulo="Contexto fiscal a partir do seu faturamento real"
          descricao="Veja o regime tributário, o faturamento dos últimos 12 meses e uma estimativa de faixa/alíquota do Simples Nacional — direto na Althea."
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
        <h1 className="text-xl font-extrabold tracking-tight text-navy">Painel Tributário</h1>
        <p className="mt-0.5 text-[12.5px] text-neutral-400">
          Contexto fiscal a partir do seu faturamento real — não substitui o cálculo do seu
          contador
        </p>
      </div>

      <div className="flex items-start gap-3 rounded-2xl border border-amber/30 bg-amber/5 p-4">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber" strokeWidth={2} />
        <p className="text-sm text-navy">
          Tudo aqui é <strong>estimativa</strong>, calculada a partir dos lançamentos da própria
          clínica. Alíquotas mudam por lei e dependem de fatores que o sistema não tem (folha de
          pagamento, enquadramento exato) — use como referência, não como guia de recolhimento.
          Sempre confirme com seu contador.
        </p>
      </div>

      {!regime ? (
        <div className="rounded-2xl border border-neutral-200 bg-white p-6 text-sm text-neutral-500 shadow-panel">
          Regime tributário não configurado ainda. Complete o cadastro da clínica pra ver o
          contexto fiscal aqui.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="flex flex-col gap-2 rounded-2xl border border-neutral-200 bg-white p-5 shadow-panel">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-navy/[0.06]">
                <Landmark className="h-4 w-4 text-navy" strokeWidth={2.2} />
              </div>
              <span className="text-xs font-semibold text-neutral-500">Regime tributário</span>
            </div>
            <p className="text-[23px] font-extrabold tracking-tight text-navy">
              {REGIME_LABEL[regime] ?? regime}
            </p>
            <p className="text-xs text-neutral-400">Definido no cadastro da clínica</p>
          </div>

          <div className="flex flex-col gap-2 rounded-2xl border border-neutral-200 bg-white p-5 shadow-panel">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-green/10">
                <TrendingUp className="h-4 w-4 text-green-dark" strokeWidth={2.2} />
              </div>
              <span className="text-xs font-semibold text-neutral-500">
                Faturamento últimos 12 meses (RBT12)
              </span>
            </div>
            <p className="text-[23px] font-extrabold tracking-tight text-navy tabular-nums">
              {formatCurrency(rbt12)}
            </p>
            <p className="text-xs text-neutral-400">
              Base usada pra definir a faixa do Simples Nacional
            </p>
          </div>

          <div className="flex flex-col gap-2 rounded-2xl border border-neutral-200 bg-white p-5 shadow-panel">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-navy/[0.06]">
                <TrendingUp className="h-4 w-4 text-navy" strokeWidth={2.2} />
              </div>
              <span className="text-xs font-semibold text-neutral-500">
                Faturamento de {monthNameBR(currentMonthStart.getUTCMonth())}
              </span>
            </div>
            <p className="text-[23px] font-extrabold tracking-tight text-navy tabular-nums">
              {formatCurrency(receitaMesAtual)}
            </p>
            <p className="text-xs text-neutral-400">
              Despesas do mês: {formatCurrency(despesaMesAtual)}
            </p>
          </div>
        </div>
      )}

      {regime === "simples_nacional" && (
        <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-panel">
          <h2 className="text-[14.5px] font-extrabold text-navy">
            Estimativa — Simples Nacional (Anexo III)
          </h2>
          <p className="mt-1 text-xs text-neutral-400">
            Aplicável quando a folha de pagamento é pelo menos 28% da receita (Fator R). Clínicas
            com folha menor podem cair no Anexo V, com alíquotas mais altas — o sistema não tem
            dado de folha de pagamento pra checar isso automaticamente.
          </p>

          {estimativa === null ? (
            <p className="mt-4 text-sm text-neutral-500">
              {rbt12 <= 0
                ? "Ainda não há faturamento suficiente registrado pra estimar a faixa."
                : "Faturamento acima do teto do Simples Nacional (R$ 4.800.000/ano) — regime provavelmente não se aplica mais."}
            </p>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <p className="text-xs font-semibold text-neutral-500">Faixa atual</p>
                <p className="mt-1 text-lg font-bold text-navy">{estimativa.faixa.faixa}ª faixa</p>
                <p className="text-xs text-neutral-400">
                  até {formatCurrency(estimativa.faixa.tetoRbt12)}/ano
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-neutral-500">Alíquota efetiva estimada</p>
                <p className="mt-1 text-lg font-bold text-navy">
                  {estimativa.aliquotaEfetivaPercent.toFixed(2).replace(".", ",")}%
                </p>
                <p className="text-xs text-neutral-400">
                  nominal da faixa: {estimativa.faixa.aliquotaNominal.toFixed(2).replace(".", ",")}%
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-neutral-500">
                  Imposto estimado no mês
                </p>
                <p className="mt-1 text-lg font-bold text-navy tabular-nums">
                  {impostoEstimadoMes !== null ? formatCurrency(impostoEstimadoMes) : "—"}
                </p>
                <p className="text-xs text-neutral-400">
                  alíquota efetiva × faturamento do mês
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {regime === "lucro_presumido" && (
        <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-panel">
          <h2 className="text-[14.5px] font-extrabold text-navy">Lucro Presumido</h2>
          <p className="mt-2 text-sm text-neutral-500">
            No Lucro Presumido, a alíquota efetiva depende de fatores que variam por clínica
            (enquadramento como sociedade uniprofissional, CNAE, presunção de lucro aplicável a
            serviços de saúde) — por isso não calculamos uma estimativa automática aqui. Os
            números de faturamento acima já ajudam seu contador a apurar o imposto do período.
          </p>
        </div>
      )}
    </div>
  );
}
