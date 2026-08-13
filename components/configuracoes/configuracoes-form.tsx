"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { updateConfiguracoes } from "@/app/(dashboard)/configuracoes/actions";
import { custoFixoPorHora } from "@/lib/calculos";
import { formatCurrency } from "@/lib/format";

interface ConfiguracoesFormProps {
  custoFixoMensal: number | null;
  horasUteisMes: number | null;
  custoHoraPadrao: number | null;
}

function toInputValue(value: number | null): string {
  return value === null ? "" : String(value);
}

function parseValor(raw: string): number | null {
  if (!raw.trim()) return null;
  const parsed = Number(raw.replace(",", "."));
  return Number.isFinite(parsed) ? parsed : NaN;
}

export function ConfiguracoesForm({
  custoFixoMensal,
  horasUteisMes,
  custoHoraPadrao,
}: ConfiguracoesFormProps) {
  const router = useRouter();

  const [custoFixoMensalInput, setCustoFixoMensalInput] = useState(
    toInputValue(custoFixoMensal)
  );
  const [horasUteisMesInput, setHorasUteisMesInput] = useState(
    toInputValue(horasUteisMes)
  );
  const [custoHoraPadraoInput, setCustoHoraPadraoInput] = useState(
    toInputValue(custoHoraPadrao)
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
      setError("Informe valores numéricos válidos.");
      return;
    }

    setIsSubmitting(true);

    const result = await updateConfiguracoes({
      custoFixoMensal: custoFixoMensalValor,
      horasUteisMes: horasUteisMesValor,
      custoHoraPadrao: custoHoraPadraoValor,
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
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="custoFixoMensal" className="text-sm font-medium text-navy">
          Custo fixo mensal (R$)
        </label>
        <input
          id="custoFixoMensal"
          type="text"
          inputMode="decimal"
          value={custoFixoMensalInput}
          onChange={(event) => setCustoFixoMensalInput(event.target.value)}
          className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
          placeholder="0,00"
        />
        <p className="text-xs text-neutral-500">
          Some tudo que a clínica paga todo mês independente de atender: aluguel,
          folha, contador, energia, internet, software, contabilidade. Não inclua
          materiais nem laboratório — esses são custos por procedimento.
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="horasUteisMes" className="text-sm font-medium text-navy">
          Horas de atendimento por mês
        </label>
        <input
          id="horasUteisMes"
          type="text"
          inputMode="decimal"
          value={horasUteisMesInput}
          onChange={(event) => setHorasUteisMesInput(event.target.value)}
          className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
          placeholder="176"
        />
        <p className="text-xs text-neutral-500">
          Quantas horas de cadeira a clínica tem disponível por mês. Ex: 8h/dia x 22
          dias = 176h. Use as horas disponíveis, não as efetivamente ocupadas.
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="custoHoraPadrao" className="text-sm font-medium text-navy">
          Custo por hora do profissional (R$/h)
        </label>
        <input
          id="custoHoraPadrao"
          type="text"
          inputMode="decimal"
          value={custoHoraPadraoInput}
          onChange={(event) => setCustoHoraPadraoInput(event.target.value)}
          className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
          placeholder="0,00"
        />
        <p className="text-xs text-neutral-500">
          Quanto custa uma hora do profissional que atende. Se for o próprio dono,
          use quanto ele quer retirar por mês dividido pelas horas trabalhadas.
        </p>
      </div>

      <div className="rounded-lg bg-green/10 p-4">
        <p className="text-sm text-navy">
          Cada hora de cadeira custa{" "}
          <span className="font-semibold text-green">
            {custoFixoHora !== null ? formatCurrency(custoFixoHora) : "—"}
          </span>{" "}
          antes de qualquer material. Esse valor é rateado automaticamente em cada
          procedimento pela duração.
        </p>
      </div>

      <div className="rounded-lg bg-amber/10 p-4">
        <p className="text-sm text-navy">
          Ao alterar esses valores, a margem de todos os procedimentos é
          recalculada automaticamente. Os relatórios financeiros usam lançamentos
          reais e não são afetados.
        </p>
      </div>

      {error && (
        <p className="text-sm text-red" role="alert">
          {error}
        </p>
      )}

      {success && !error && (
        <p className="text-sm text-green" role="status">
          Configurações salvas.
        </p>
      )}

      <button
        type="submit"
        disabled={isSubmitting}
        className="self-start rounded-lg bg-green px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isSubmitting ? "Salvando..." : "Salvar"}
      </button>
    </form>
  );
}
