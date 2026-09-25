"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Pencil, X } from "lucide-react";
import { updateProcedimento } from "@/app/(dashboard)/procedimentos/actions";
import type { Procedimento } from "@/types/procedimento";
import { useT, useTraduzErro } from "@/components/i18n/i18n-provider";

function parseValor(raw: string): number {
  if (!raw.trim()) return 0;
  const parsed = Number(raw.replace(",", "."));
  return Number.isFinite(parsed) ? parsed : NaN;
}

export function EditarProcedimentoButton({ procedimento }: { procedimento: Procedimento }) {
  const t = useT().procedimentos;
  const tr = useTraduzErro();
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [nome, setNome] = useState(procedimento.nome);
  const [precoVenda, setPrecoVenda] = useState(String(procedimento.precoVenda));
  const [custoMaterial, setCustoMaterial] = useState(String(procedimento.custoMaterial));
  const [custoLaboratorio, setCustoLaboratorio] = useState(
    String(procedimento.custoLaboratorio)
  );
  const [duracaoMinutos, setDuracaoMinutos] = useState(String(procedimento.duracaoMinutos));
  const [custoHoraProfissional, setCustoHoraProfissional] = useState(
    String(procedimento.custoHoraProfissional)
  );
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function abrir() {
    setNome(procedimento.nome);
    setPrecoVenda(String(procedimento.precoVenda));
    setCustoMaterial(String(procedimento.custoMaterial));
    setCustoLaboratorio(String(procedimento.custoLaboratorio));
    setDuracaoMinutos(String(procedimento.duracaoMinutos));
    setCustoHoraProfissional(String(procedimento.custoHoraProfissional));
    setError(null);
    setIsOpen(true);
  }

  function handleClose() {
    setIsOpen(false);
    setError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!nome.trim()) {
      setError(tr("Informe o nome do procedimento."));
      return;
    }

    const precoVendaNumerico = parseValor(precoVenda);
    const custoMaterialNumerico = parseValor(custoMaterial);
    const custoLaboratorioNumerico = parseValor(custoLaboratorio);
    const custoHoraNumerico = parseValor(custoHoraProfissional);
    const duracaoNumerica = Number(duracaoMinutos);

    if (!Number.isFinite(precoVendaNumerico) || precoVendaNumerico <= 0) {
      setError(tr("Informe um preço de venda válido."));
      return;
    }

    if (
      !Number.isFinite(custoMaterialNumerico) ||
      !Number.isFinite(custoLaboratorioNumerico) ||
      !Number.isFinite(custoHoraNumerico)
    ) {
      setError(t.erroCustos);
      return;
    }

    if (!Number.isFinite(duracaoNumerica) || duracaoNumerica <= 0) {
      setError(t.erroDuracao);
      return;
    }

    setIsSubmitting(true);

    const result = await updateProcedimento(procedimento.id, {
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

    router.refresh();
    handleClose();
  }

  return (
    <>
      <button
        type="button"
        onClick={abrir}
        className="rounded-md p-1.5 text-neutral-400 transition-colors hover:bg-navy/5 hover:text-navy"
        aria-label={t.editarDe(procedimento.nome)}
      >
        <Pencil className="h-3.5 w-3.5" strokeWidth={2} />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="absolute inset-0" onClick={handleClose} aria-hidden="true" />

          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="editar-procedimento-title"
            className="relative max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-xl bg-white p-5 shadow-lg sm:p-6"
          >
            <div className="mb-5 flex items-center justify-between">
              <h2 id="editar-procedimento-title" className="text-lg font-semibold text-navy">
                {t.editar}
              </h2>
              <button
                type="button"
                onClick={handleClose}
                className="rounded-md p-1 text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-neutral-600"
                aria-label={t.fechar}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="edit-nome" className="text-sm font-medium text-navy">
                  {t.nome}
                </label>
                <input
                  id="edit-nome"
                  type="text"
                  required
                  value={nome}
                  onChange={(event) => setNome(event.target.value)}
                  className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="edit-precoVenda" className="text-sm font-medium text-navy">
                  {t.preco}
                </label>
                <input
                  id="edit-precoVenda"
                  type="text"
                  inputMode="decimal"
                  required
                  value={precoVenda}
                  onChange={(event) => setPrecoVenda(event.target.value)}
                  className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="edit-custoMaterial" className="text-sm font-medium text-navy">
                    {t.material}
                  </label>
                  <input
                    id="edit-custoMaterial"
                    type="text"
                    inputMode="decimal"
                    value={custoMaterial}
                    onChange={(event) => setCustoMaterial(event.target.value)}
                    className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="edit-custoLaboratorio" className="text-sm font-medium text-navy">
                    {t.laboratorio}
                  </label>
                  <input
                    id="edit-custoLaboratorio"
                    type="text"
                    inputMode="decimal"
                    value={custoLaboratorio}
                    onChange={(event) => setCustoLaboratorio(event.target.value)}
                    className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="edit-duracaoMinutos" className="text-sm font-medium text-navy">
                    {t.duracao}
                  </label>
                  <input
                    id="edit-duracaoMinutos"
                    type="number"
                    min={1}
                    step={1}
                    required
                    value={duracaoMinutos}
                    onChange={(event) => setDuracaoMinutos(event.target.value)}
                    className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="edit-custoHoraProfissional"
                    className="text-sm font-medium text-navy"
                  >
                    {t.hora}
                  </label>
                  <input
                    id="edit-custoHoraProfissional"
                    type="text"
                    inputMode="decimal"
                    value={custoHoraProfissional}
                    onChange={(event) => setCustoHoraProfissional(event.target.value)}
                    className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                  />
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
                {isSubmitting ? t.salvando : t.salvarAlteracoes}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
