"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  updateConfiguracoes,
  type TaxasRecebimentoInput,
} from "@/app/(dashboard)/configuracoes/actions";
import { custoFixoPorHora, taxaEfetivaMedia } from "@/lib/calculos";
import { formatCurrency } from "@/lib/format";
import { useT, useTraduzErro } from "@/components/i18n/i18n-provider";
import { rich } from "@/lib/i18n/rich";

// Precisa bater com o número do arquivo em supabase/migrations/.
const MIGRATION_TAXAS = "012";

export type TaxasState =
  | ({ status: "ok" } & TaxasRecebimentoInput)
  | { status: "migration_pendente" }
  | { status: "erro" };

interface ConfiguracoesFormProps {
  custoFixoMensal: number | null;
  horasUteisMes: number | null;
  custoHoraPadrao: number | null;
  taxas: TaxasState;
  /** Renderizado entre os campos e o botão Salvar, fora do <form> (o card de
   *  convênios tem formulários próprios e form dentro de form é inválido). */
  antesDoBotao?: ReactNode;
}

const FORM_ID = "configuracoes-form";

const TAXAS_DEFAULT: TaxasRecebimentoInput = {
  taxaDebito: 1.99,
  taxaCreditoVista: 3.49,
  taxaCreditoParcelado: 4.99,
  usaAntecipacao: false,
  taxaAntecipacao: 2.0,
  mixDinheiroPix: 30,
  mixDebito: 25,
  mixCreditoVista: 25,
  mixCreditoParcelado: 20,
};

function toInputValue(value: number | null): string {
  return value === null ? "" : String(value);
}

function parseValor(raw: string): number | null {
  if (!raw.trim()) return null;
  const parsed = Number(raw.replace(",", "."));
  return Number.isFinite(parsed) ? parsed : NaN;
}

/** Percentual: mesmo parse de parseValor, mas sem permitir vazio (sempre tem
 *  um default vindo do banco, então o campo nunca deveria ficar em branco). */
function parsePercent(raw: string): number {
  const parsed = Number(raw.trim().replace(",", "."));
  return Number.isFinite(parsed) ? parsed : NaN;
}

export function ConfiguracoesForm({
  custoFixoMensal,
  horasUteisMes,
  custoHoraPadrao,
  taxas,
  antesDoBotao,
}: ConfiguracoesFormProps) {
  const t = useT().config;
  const tr = useTraduzErro();
  const router = useRouter();

  // Quando a migration 012 ainda não rodou (ou a leitura falhou), não há
  // dado real de taxas — os inputs ficam desabilitados mostrando o default
  // que a migration vai aplicar, só pra dar uma prévia visual.
  const taxasIniciais = taxas.status === "ok" ? taxas : TAXAS_DEFAULT;
  const taxasEditaveis = taxas.status === "ok";
  const taxasIndisponiveis = taxas.status === "erro";

  const [custoFixoMensalInput, setCustoFixoMensalInput] = useState(
    toInputValue(custoFixoMensal)
  );
  const [horasUteisMesInput, setHorasUteisMesInput] = useState(
    toInputValue(horasUteisMes)
  );
  const [custoHoraPadraoInput, setCustoHoraPadraoInput] = useState(
    toInputValue(custoHoraPadrao)
  );

  const [taxaDebitoInput, setTaxaDebitoInput] = useState(
    String(taxasIniciais.taxaDebito)
  );
  const [taxaCreditoVistaInput, setTaxaCreditoVistaInput] = useState(
    String(taxasIniciais.taxaCreditoVista)
  );
  const [taxaCreditoParceladoInput, setTaxaCreditoParceladoInput] = useState(
    String(taxasIniciais.taxaCreditoParcelado)
  );
  const [usaAntecipacaoInput, setUsaAntecipacaoInput] = useState(
    taxasIniciais.usaAntecipacao
  );
  const [taxaAntecipacaoInput, setTaxaAntecipacaoInput] = useState(
    String(taxasIniciais.taxaAntecipacao)
  );
  const [mixDinheiroPixInput, setMixDinheiroPixInput] = useState(
    String(taxasIniciais.mixDinheiroPix)
  );
  const [mixDebitoInput, setMixDebitoInput] = useState(
    String(taxasIniciais.mixDebito)
  );
  const [mixCreditoVistaInput, setMixCreditoVistaInput] = useState(
    String(taxasIniciais.mixCreditoVista)
  );
  const [mixCreditoParceladoInput, setMixCreditoParceladoInput] = useState(
    String(taxasIniciais.mixCreditoParcelado)
  );

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const custoFixoMensalNumero = parseValor(custoFixoMensalInput);
  const horasUteisMesNumero = parseValor(horasUteisMesInput);
  const custoFixoHora =
    Number.isFinite(custoFixoMensalNumero) && Number.isFinite(horasUteisMesNumero)
      ? custoFixoPorHora(custoFixoMensalNumero, horasUteisMesNumero)
      : null;

  const taxaDebitoNumero = parsePercent(taxaDebitoInput);
  const taxaCreditoVistaNumero = parsePercent(taxaCreditoVistaInput);
  const taxaCreditoParceladoNumero = parsePercent(taxaCreditoParceladoInput);
  const taxaAntecipacaoNumero = parsePercent(taxaAntecipacaoInput);
  const mixDinheiroPixNumero = parsePercent(mixDinheiroPixInput);
  const mixDebitoNumero = parsePercent(mixDebitoInput);
  const mixCreditoVistaNumero = parsePercent(mixCreditoVistaInput);
  const mixCreditoParceladoNumero = parsePercent(mixCreditoParceladoInput);

  const somaMix =
    (Number.isFinite(mixDinheiroPixNumero) ? mixDinheiroPixNumero : 0) +
    (Number.isFinite(mixDebitoNumero) ? mixDebitoNumero : 0) +
    (Number.isFinite(mixCreditoVistaNumero) ? mixCreditoVistaNumero : 0) +
    (Number.isFinite(mixCreditoParceladoNumero) ? mixCreditoParceladoNumero : 0);
  const mixValido = Math.abs(somaMix - 100) <= 0.01;

  const taxasValidas =
    Number.isFinite(taxaDebitoNumero) &&
    Number.isFinite(taxaCreditoVistaNumero) &&
    Number.isFinite(taxaCreditoParceladoNumero) &&
    Number.isFinite(taxaAntecipacaoNumero) &&
    Number.isFinite(mixDinheiroPixNumero) &&
    Number.isFinite(mixDebitoNumero) &&
    Number.isFinite(mixCreditoVistaNumero) &&
    Number.isFinite(mixCreditoParceladoNumero);

  const taxaEfetiva =
    taxasEditaveis && taxasValidas
      ? taxaEfetivaMedia({
          taxa_debito: taxaDebitoNumero,
          taxa_credito_vista: taxaCreditoVistaNumero,
          taxa_credito_parcelado: taxaCreditoParceladoNumero,
          usa_antecipacao: usaAntecipacaoInput,
          taxa_antecipacao: taxaAntecipacaoNumero,
          mix_dinheiro_pix: mixDinheiroPixNumero,
          mix_debito: mixDebitoNumero,
          mix_credito_vista: mixCreditoVistaNumero,
          mix_credito_parcelado: mixCreditoParceladoNumero,
        })
      : null;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(false);

    const custoFixoMensalValor = parseValor(custoFixoMensalInput);
    const horasUteisMesValor = parseValor(horasUteisMesInput);
    const custoHoraPadraoValor = parseValor(custoHoraPadraoInput);

    if (
      Number.isNaN(custoFixoMensalValor) ||
      Number.isNaN(horasUteisMesValor) ||
      Number.isNaN(custoHoraPadraoValor)
    ) {
      setError(t.erroNumeros);
      return;
    }

    let taxasPayload: TaxasRecebimentoInput | undefined;

    if (taxasEditaveis) {
      if (!taxasValidas) {
        setError(tr("Informe percentuais válidos nas taxas de recebimento."));
        return;
      }

      if (!mixValido) {
        setError(
          t.erroMix(somaMix.toFixed(1))
        );
        return;
      }

      taxasPayload = {
        taxaDebito: taxaDebitoNumero,
        taxaCreditoVista: taxaCreditoVistaNumero,
        taxaCreditoParcelado: taxaCreditoParceladoNumero,
        usaAntecipacao: usaAntecipacaoInput,
        taxaAntecipacao: taxaAntecipacaoNumero,
        mixDinheiroPix: mixDinheiroPixNumero,
        mixDebito: mixDebitoNumero,
        mixCreditoVista: mixCreditoVistaNumero,
        mixCreditoParcelado: mixCreditoParceladoNumero,
      };
    }

    setIsSubmitting(true);

    const result = await updateConfiguracoes({
      custoFixoMensal: custoFixoMensalValor,
      horasUteisMes: horasUteisMesValor,
      custoHoraPadrao: custoHoraPadraoValor,
      taxas: taxasPayload,
    });

    setIsSubmitting(false);

    if (result.error) {
      setError(result.error);
      return;
    }

    setSuccess(true);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-5">
      <form id={FORM_ID} onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <div className="flex flex-col gap-5 rounded-2xl border border-neutral-200 bg-card p-6 shadow-panel">
            <h2 className="text-sm font-semibold text-ink">{t.custoFixo}</h2>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="custoFixoMensal" className="text-sm font-medium text-ink">
                {t.custoFixoMensal}
              </label>
              <input
                id="custoFixoMensal"
                type="text"
                inputMode="decimal"
                value={custoFixoMensalInput}
                onChange={(event) => setCustoFixoMensalInput(event.target.value)}
                className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-ink outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                placeholder="0,00"
              />
              <p className="text-xs text-neutral-500">
                {t.custoFixoAjuda}
              </p>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="horasUteisMes" className="text-sm font-medium text-ink">
                {t.horas}
              </label>
              <input
                id="horasUteisMes"
                type="text"
                inputMode="decimal"
                value={horasUteisMesInput}
                onChange={(event) => setHorasUteisMesInput(event.target.value)}
                className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-ink outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                placeholder="176"
              />
              <p className="text-xs text-neutral-500">
                {t.horasAjuda}
              </p>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="custoHoraPadrao" className="text-sm font-medium text-ink">
                {t.custoHora}
              </label>
              <input
                id="custoHoraPadrao"
                type="text"
                inputMode="decimal"
                value={custoHoraPadraoInput}
                onChange={(event) => setCustoHoraPadraoInput(event.target.value)}
                className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-ink outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                placeholder="0,00"
              />
              <p className="text-xs text-neutral-500">
                {t.custoHoraAjuda}
              </p>
            </div>

            <div className="rounded-lg bg-green/10 p-4">
              <p className="text-sm text-ink">
                {custoFixoHora !== null ? (
                  rich(
                    t.calculoHora(
                      formatCurrency(custoFixoMensalNumero as number),
                      horasUteisMesNumero as number,
                      formatCurrency(custoFixoHora)
                    )
                  )
                ) : (
                  t.preenchaCusto
                )}
              </p>
              <p className="mt-1 text-xs text-ink/70">
                {t.horaNaoInclui}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-4 rounded-2xl border border-neutral-200 bg-card p-6 shadow-panel">
            <div className="flex flex-col gap-1">
              <h2 className="text-sm font-semibold text-ink">{t.taxas}</h2>
              {taxasEditaveis && (
                <p className="text-xs text-neutral-500">
                  {t.taxasAjuda}
                </p>
              )}
            </div>

            {taxas.status === "migration_pendente" && (
              <div className="rounded-lg bg-amber/10 p-4">
                <p className="text-sm text-ink">
                  <strong>{t.migrationPendente}</strong> {t.migrationTexto(MIGRATION_TAXAS)}
                </p>
              </div>
            )}

            {taxasIndisponiveis && (
              <div className="rounded-lg bg-red/10 p-4">
                <p className="text-sm text-red">
                  {t.erroTaxas}
                </p>
              </div>
            )}

            {!taxasIndisponiveis && (
              <fieldset disabled={!taxasEditaveis} className="contents">
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="taxaDebito" className="text-sm font-medium text-ink">
                      {t.taxaDebito}
                    </label>
                    <input
                      id="taxaDebito"
                      type="text"
                      inputMode="decimal"
                      value={taxaDebitoInput}
                      onChange={(event) => setTaxaDebitoInput(event.target.value)}
                      className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-ink outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green disabled:cursor-not-allowed disabled:bg-neutral-100 disabled:text-neutral-400"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="taxaCreditoVista"
                      className="text-sm font-medium text-ink"
                    >
                      {t.taxaVista}
                    </label>
                    <input
                      id="taxaCreditoVista"
                      type="text"
                      inputMode="decimal"
                      value={taxaCreditoVistaInput}
                      onChange={(event) => setTaxaCreditoVistaInput(event.target.value)}
                      className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-ink outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green disabled:cursor-not-allowed disabled:bg-neutral-100 disabled:text-neutral-400"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="taxaCreditoParcelado"
                    className="text-sm font-medium text-ink"
                  >
                    {t.taxaParcelado}
                  </label>
                  <input
                    id="taxaCreditoParcelado"
                    type="text"
                    inputMode="decimal"
                    value={taxaCreditoParceladoInput}
                    onChange={(event) => setTaxaCreditoParceladoInput(event.target.value)}
                    className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-ink outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green disabled:cursor-not-allowed disabled:bg-neutral-100 disabled:text-neutral-400"
                  />
                  <p className="text-xs text-neutral-500">
                    {t.taxaParceladoAjuda}
                  </p>
                </div>

                <div className="flex flex-col gap-2">
                  <label className="flex items-center gap-2 text-sm font-medium text-ink">
                    <input
                      type="checkbox"
                      checked={usaAntecipacaoInput}
                      onChange={(event) => setUsaAntecipacaoInput(event.target.checked)}
                      className="h-4 w-4 rounded border-neutral-300 accent-green"
                    />
                    {t.antecipacao}
                  </label>
                  <p className="text-xs text-neutral-500">
                    {t.antecipacaoAjuda}
                  </p>

                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="taxaAntecipacao"
                      className="text-sm font-medium text-ink"
                    >
                      {t.taxaAntecipacao}
                    </label>
                    <input
                      id="taxaAntecipacao"
                      type="text"
                      inputMode="decimal"
                      value={taxaAntecipacaoInput}
                      onChange={(event) => setTaxaAntecipacaoInput(event.target.value)}
                      disabled={!taxasEditaveis || !usaAntecipacaoInput}
                      className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-ink outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green disabled:cursor-not-allowed disabled:bg-neutral-100 disabled:text-neutral-400"
                    />
                  </div>
                </div>
              </fieldset>
            )}
          </div>

          <div className="flex flex-col gap-4 rounded-2xl border border-neutral-200 bg-card p-6 shadow-panel">
            <div className="flex flex-col gap-1">
              <h2 className="text-sm font-semibold text-ink">{t.mix}</h2>
              <p className="text-xs text-neutral-500">
                {t.mixAjuda}
              </p>
            </div>

            {!taxasIndisponiveis && (
              <fieldset disabled={!taxasEditaveis} className="contents">
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="mixDinheiroPix"
                      className="text-xs font-medium text-neutral-500"
                    >
                      {t.mixPix}
                    </label>
                    <input
                      id="mixDinheiroPix"
                      type="text"
                      inputMode="decimal"
                      value={mixDinheiroPixInput}
                      onChange={(event) => setMixDinheiroPixInput(event.target.value)}
                      className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-ink outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green disabled:cursor-not-allowed disabled:bg-neutral-100 disabled:text-neutral-400"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="mixDebito"
                      className="text-xs font-medium text-neutral-500"
                    >
                      {t.mixDebito}
                    </label>
                    <input
                      id="mixDebito"
                      type="text"
                      inputMode="decimal"
                      value={mixDebitoInput}
                      onChange={(event) => setMixDebitoInput(event.target.value)}
                      className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-ink outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green disabled:cursor-not-allowed disabled:bg-neutral-100 disabled:text-neutral-400"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="mixCreditoVista"
                      className="text-xs font-medium text-neutral-500"
                    >
                      {t.mixVista}
                    </label>
                    <input
                      id="mixCreditoVista"
                      type="text"
                      inputMode="decimal"
                      value={mixCreditoVistaInput}
                      onChange={(event) => setMixCreditoVistaInput(event.target.value)}
                      className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-ink outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green disabled:cursor-not-allowed disabled:bg-neutral-100 disabled:text-neutral-400"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="mixCreditoParcelado"
                      className="text-xs font-medium text-neutral-500"
                    >
                      {t.mixParcelado}
                    </label>
                    <input
                      id="mixCreditoParcelado"
                      type="text"
                      inputMode="decimal"
                      value={mixCreditoParceladoInput}
                      onChange={(event) =>
                        setMixCreditoParceladoInput(event.target.value)
                      }
                      className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-ink outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green disabled:cursor-not-allowed disabled:bg-neutral-100 disabled:text-neutral-400"
                    />
                  </div>
                </div>

                <p
                  className={`text-xs font-medium ${mixValido ? "text-green" : "text-red"}`}
                >
                  {t.somaAtual(somaMix.toFixed(1))}
                  {!mixValido && t.precisa100}
                </p>
              </fieldset>
            )}

            {taxaEfetiva !== null && (
              <div className="rounded-lg bg-green/10 p-4">
                <p className="text-sm text-ink">
                  {rich(t.taxaEfetiva(taxaEfetiva.toFixed(2)))}
                </p>
              </div>
            )}
          </div>
        </div>
      </form>

      {antesDoBotao}

      <div className="rounded-lg bg-amber/10 p-4">
        <p className="text-sm text-ink">
          {t.avisoRecalculo}
        </p>
      </div>

      {error && (
        <p className="text-sm text-red" role="alert">
          {error}
        </p>
      )}

      {success && !error && (
        <p className="text-sm text-green" role="status">
          {t.salvas}
        </p>
      )}

      <button
        type="submit"
        form={FORM_ID}
        disabled={isSubmitting}
        className="self-start rounded-lg bg-green px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isSubmitting ? t.salvando : t.salvar}
      </button>
    </div>
  );
}
