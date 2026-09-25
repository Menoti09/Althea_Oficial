"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Plus, X } from "lucide-react";
import { LEAD_ORIGEM_OPTIONS } from "@/lib/crm/config";
import { useT, useTraduzErro } from "@/components/i18n/i18n-provider";
import { createLead } from "@/app/(dashboard)/crm/actions";
import type { LeadOrigem } from "@/types/lead";

export function NewLeadButton() {
  const t = useT().crm;
  const tr = useTraduzErro();
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);

  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");
  const [email, setEmail] = useState("");
  const [origem, setOrigem] = useState<LeadOrigem>(LEAD_ORIGEM_OPTIONS[0]);
  const [valorEstimado, setValorEstimado] = useState("");
  const [observacoes, setObservacoes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function resetForm() {
    setNome("");
    setTelefone("");
    setEmail("");
    setOrigem(LEAD_ORIGEM_OPTIONS[0]);
    setValorEstimado("");
    setObservacoes("");
    setError(null);
  }

  function handleClose() {
    setIsOpen(false);
    resetForm();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!nome.trim()) {
      setError(tr("Informe o nome do lead."));
      return;
    }

    let valorEstimadoNumerico: number | null = null;
    if (valorEstimado.trim()) {
      const parsed = Number(valorEstimado.replace(",", "."));
      if (!Number.isFinite(parsed) || parsed < 0) {
        setError(t.erroValor);
        return;
      }
      valorEstimadoNumerico = parsed;
    }

    setIsSubmitting(true);

    const result = await createLead({
      nome,
      telefone,
      email,
      origem,
      observacoes,
      valorEstimado: valorEstimadoNumerico,
    });

    setIsSubmitting(false);

    if (result.error) {
      setError(result.error);
      return;
    }

    handleClose();
    router.refresh();
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2 rounded-lg bg-green px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90"
      >
        <Plus className="h-4 w-4" strokeWidth={2} />
        {t.novo}
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="absolute inset-0" onClick={handleClose} aria-hidden="true" />

          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="new-lead-title"
            className="relative max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-xl bg-white p-5 shadow-lg sm:p-6"
          >
            <div className="mb-5 flex items-center justify-between">
              <h2 id="new-lead-title" className="text-lg font-semibold text-navy">
                Novo lead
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
                <label htmlFor="nome" className="text-sm font-medium text-navy">
                  {t.nome}
                </label>
                <input
                  id="nome"
                  type="text"
                  required
                  value={nome}
                  onChange={(event) => setNome(event.target.value)}
                  className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                  placeholder={t.nomePh}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="telefone" className="text-sm font-medium text-navy">
                    {t.telefone}
                  </label>
                  <input
                    id="telefone"
                    type="tel"
                    value={telefone}
                    onChange={(event) => setTelefone(event.target.value)}
                    className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                    placeholder="(11) 99999-9999"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="origem" className="text-sm font-medium text-navy">
                    {t.origem}
                  </label>
                  <select
                    id="origem"
                    required
                    value={origem}
                    onChange={(event) => setOrigem(event.target.value as LeadOrigem)}
                    className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                  >
                    {LEAD_ORIGEM_OPTIONS.map((item) => (
                      <option key={item} value={item}>
                        {t.origens[item]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="valorEstimado" className="text-sm font-medium text-navy">
                  {t.valorEstimado}
                </label>
                <input
                  id="valorEstimado"
                  type="text"
                  inputMode="decimal"
                  value={valorEstimado}
                  onChange={(event) => setValorEstimado(event.target.value)}
                  className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                  placeholder={t.valorPh}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="email" className="text-sm font-medium text-navy">
                  {t.email}
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                  placeholder="lead@email.com"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="observacoes" className="text-sm font-medium text-navy">
                  {t.observacoes}
                </label>
                <textarea
                  id="observacoes"
                  rows={3}
                  value={observacoes}
                  onChange={(event) => setObservacoes(event.target.value)}
                  className="resize-none rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                  placeholder={t.observacoesPh}
                />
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
                {isSubmitting ? t.salvando : t.confirmar}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
