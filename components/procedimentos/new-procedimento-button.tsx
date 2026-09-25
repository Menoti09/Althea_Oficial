"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Plus, X } from "lucide-react";
import { createProcedimento } from "@/app/(dashboard)/procedimentos/actions";
import { createLancamento } from "@/app/(dashboard)/financeiro/actions";
import { formatCurrency } from "@/lib/format";
import { todaySP } from "@/lib/calculos";

function parseValor(raw: string): number {
  if (!raw.trim()) return 0;
  const parsed = Number(raw.replace(",", "."));
  return Number.isFinite(parsed) ? parsed : NaN;
}

interface CustosPendentes {
  nome: string;
  custoMaterial: number;
  custoLaboratorio: number;
}

interface NewProcedimentoButtonProps {
  custoHoraPadrao: number | null;
}

export function NewProcedimentoButton({
  custoHoraPadrao,
}: NewProcedimentoButtonProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [step, setStep] = useState<"form" | "confirmarDespesa">("form");
  const [custosPendentes, setCustosPendentes] = useState<CustosPendentes | null>(
    null
  );

  const custoHoraPadraoInicial = custoHoraPadrao !== null ? String(custoHoraPadrao) : "";

  const [nome, setNome] = useState("");
  const [precoVenda, setPrecoVenda] = useState("");
  const [custoMaterial, setCustoMaterial] = useState("");
  const [custoLaboratorio, setCustoLaboratorio] = useState("");
  const [duracaoMinutos, setDuracaoMinutos] = useState("60");
  const [custoHoraProfissional, setCustoHoraProfissional] = useState(
    custoHoraPadraoInicial
  );
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function resetForm() {
    setNome("");
    setPrecoVenda("");
    setCustoMaterial("");
    setCustoLaboratorio("");
    setDuracaoMinutos("60");
    setCustoHoraProfissional(custoHoraPadraoInicial);
    setError(null);
    setStep("form");
    setCustosPendentes(null);
  }

  function handleClose() {
    setIsOpen(false);
    resetForm();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!nome.trim()) {
      setError("Informe o nome do procedimento.");
      return;
    }

    const precoVendaNumerico = parseValor(precoVenda);
    const custoMaterialNumerico = parseValor(custoMaterial);
    const custoLaboratorioNumerico = parseValor(custoLaboratorio);
    const custoHoraNumerico = parseValor(custoHoraProfissional);
    const duracaoNumerica = Number(duracaoMinutos);

    if (!Number.isFinite(precoVendaNumerico) || precoVendaNumerico <= 0) {
      setError("Informe um preço de venda válido.");
      return;
    }

    if (
      !Number.isFinite(custoMaterialNumerico) ||
      !Number.isFinite(custoLaboratorioNumerico) ||
      !Number.isFinite(custoHoraNumerico)
    ) {
      setError("Informe valores válidos para os custos.");
      return;
    }

    if (!Number.isFinite(duracaoNumerica) || duracaoNumerica <= 0) {
      setError("Informe uma duração válida em minutos.");
      return;
    }

    setIsSubmitting(true);

    const result = await createProcedimento({
      nome,
      precoVenda: precoVendaNumerico,
      custoMaterial: custoMaterialNumerico,
      custoLaboratorio: custoLaboratorioNumerico,
      duracaoMinutos: duracaoNumerica,
      custoHoraProfissional: custoHoraNumerico,
    });

    setIsSubmitting(false);

    if (result.error) {
      setError(result.error);
      return;
    }

    // O procedimento já foi criado — atualiza a lista por trás do modal.
    router.refresh();

    if (custoMaterialNumerico > 0 || custoLaboratorioNumerico > 0) {
      setCustosPendentes({
        nome: nome.trim(),
        custoMaterial: custoMaterialNumerico,
        custoLaboratorio: custoLaboratorioNumerico,
      });
      setStep("confirmarDespesa");
      return;
    }

    handleClose();
  }

  async function handleRegistrarDespesas() {
    if (!custosPendentes) return;
    setError(null);
    setIsSubmitting(true);

    const hoje = todaySP();
    const tarefas = [];

    if (custosPendentes.custoMaterial > 0) {
      tarefas.push(
        createLancamento({
          tipo: "despesa",
          categoria: "Material",
          descricao: `Material - ${custosPendentes.nome}`,
          valor: custosPendentes.custoMaterial,
          data: hoje,
        })
      );
    }

    if (custosPendentes.custoLaboratorio > 0) {
      tarefas.push(
        createLancamento({
          tipo: "despesa",
          categoria: "Outro",
          descricao: `Laboratório - ${custosPendentes.nome}`,
          valor: custosPendentes.custoLaboratorio,
          data: hoje,
        })
      );
    }

    const resultados = await Promise.all(tarefas);
    setIsSubmitting(false);

    const primeiroErro = resultados.find((resultado) => resultado.error)?.error;
    if (primeiroErro) {
      setError(primeiroErro);
      return;
    }

    router.refresh();
    handleClose();
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2 rounded-lg bg-green px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90"
      >
        <Plus className="h-4 w-4" strokeWidth={2} />
        Novo procedimento
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="absolute inset-0" onClick={handleClose} aria-hidden="true" />

          {step === "form" ? (
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="new-procedimento-title"
              className="relative max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-xl bg-white p-5 shadow-lg sm:p-6"
            >
              <div className="mb-5 flex items-center justify-between">
                <h2
                  id="new-procedimento-title"
                  className="text-lg font-semibold text-navy"
                >
                  Novo procedimento
                </h2>
                <button
                  type="button"
                  onClick={handleClose}
                  className="rounded-md p-1 text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-neutral-600"
                  aria-label="Fechar"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="nome" className="text-sm font-medium text-navy">
                    Nome
                  </label>
                  <input
                    id="nome"
                    type="text"
                    required
                    value={nome}
                    onChange={(event) => setNome(event.target.value)}
                    className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                    placeholder="Ex.: Limpeza de pele, Canal, Consulta de rotina"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="precoVenda"
                    className="text-sm font-medium text-navy"
                  >
                    Preço de venda (R$)
                  </label>
                  <input
                    id="precoVenda"
                    type="text"
                    inputMode="decimal"
                    required
                    value={precoVenda}
                    onChange={(event) => setPrecoVenda(event.target.value)}
                    className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                    placeholder="0,00"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="custoMaterial"
                      className="text-sm font-medium text-navy"
                    >
                      Custo de material (R$)
                    </label>
                    <input
                      id="custoMaterial"
                      type="text"
                      inputMode="decimal"
                      value={custoMaterial}
                      onChange={(event) => setCustoMaterial(event.target.value)}
                      className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                      placeholder="0,00"
                    />
                    <p className="text-xs text-neutral-500">
                      Insumos consumidos neste procedimento: resina, anestésico,
                      descartáveis.
                    </p>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="custoLaboratorio"
                      className="text-sm font-medium text-navy"
                    >
                      Custo de laboratório (R$)
                    </label>
                    <input
                      id="custoLaboratorio"
                      type="text"
                      inputMode="decimal"
                      value={custoLaboratorio}
                      onChange={(event) => setCustoLaboratorio(event.target.value)}
                      className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                      placeholder="0,00"
                    />
                    <p className="text-xs text-neutral-500">
                      Valor pago ao laboratório protético, quando houver.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="duracaoMinutos"
                      className="text-sm font-medium text-navy"
                    >
                      Duração (min)
                    </label>
                    <input
                      id="duracaoMinutos"
                      type="number"
                      min={1}
                      step={1}
                      required
                      value={duracaoMinutos}
                      onChange={(event) => setDuracaoMinutos(event.target.value)}
                      className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                    />
                    <p className="text-xs text-neutral-500">
                      Tempo total de cadeira ocupada, incluindo preparo e limpeza.
                    </p>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="custoHoraProfissional"
                      className="text-sm font-medium text-navy"
                    >
                      Custo hora do profissional (R$)
                    </label>
                    <input
                      id="custoHoraProfissional"
                      type="text"
                      inputMode="decimal"
                      value={custoHoraProfissional}
                      onChange={(event) =>
                        setCustoHoraProfissional(event.target.value)
                      }
                      className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                      placeholder="0,00"
                    />
                    <p className="text-xs text-neutral-500">
                      Quanto custa uma hora do profissional que realiza este
                      procedimento.
                    </p>
                  </div>
                </div>

                {error && (
                  <p className="text-sm text-red" role="alert">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="mt-1 rounded-lg bg-green px-3 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSubmitting ? "Salvando..." : "Confirmar"}
                </button>
              </form>
            </div>
          ) : (
            custosPendentes && (
              <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="confirmar-despesa-title"
                className="relative max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-xl bg-white p-5 shadow-lg sm:p-6"
              >
                <h2
                  id="confirmar-despesa-title"
                  className="text-lg font-semibold text-navy"
                >
                  Procedimento criado
                </h2>
                <p className="mt-1 text-sm text-neutral-500">
                  Quer registrar os custos de {custosPendentes.nome} como despesa
                  no Financeiro?
                </p>

                <div className="mt-4 flex flex-col gap-2 rounded-lg border border-neutral-200 bg-neutral-50 p-3">
                  {custosPendentes.custoMaterial > 0 && (
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-neutral-500">Material</span>
                      <span className="font-medium text-navy">
                        {formatCurrency(custosPendentes.custoMaterial)}
                      </span>
                    </div>
                  )}
                  {custosPendentes.custoLaboratorio > 0 && (
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-neutral-500">Laboratório</span>
                      <span className="font-medium text-navy">
                        {formatCurrency(custosPendentes.custoLaboratorio)}
                      </span>
                    </div>
                  )}
                </div>

                {error && (
                  <p className="mt-3 text-sm text-red" role="alert">
                    {error}
                  </p>
                )}

                <div className="mt-5 flex gap-3">
                  <button
                    type="button"
                    onClick={handleClose}
                    disabled={isSubmitting}
                    className="flex-1 rounded-lg border border-neutral-300 px-3 py-2 text-sm font-medium text-navy transition-colors hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    Agora não
                  </button>
                  <button
                    type="button"
                    onClick={handleRegistrarDespesas}
                    disabled={isSubmitting}
                    className="flex-1 rounded-lg bg-green px-3 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isSubmitting ? "Registrando..." : "Sim, registrar"}
                  </button>
                </div>
              </div>
            )
          )}
        </div>
      )}
    </>
  );
}
