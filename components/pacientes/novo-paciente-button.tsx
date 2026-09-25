"use client";

import { useState, type FormEvent } from "react";
import { Plus, X } from "lucide-react";
import { createPaciente } from "@/app/(dashboard)/pacientes/actions";
import { useT } from "@/components/i18n/i18n-provider";
import { ConvenioSelect, type ConvenioOpcao } from "./convenio-select";

const FORM_INICIAL = {
  nome: "",
  cpf: "",
  telefone: "",
  email: "",
  dataNascimento: "",
  profissao: "",
  convenioId: "",
};

export function NovoPacienteButton({ convenios }: { convenios: ConvenioOpcao[] }) {
  const t = useT().pacientes;
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState(FORM_INICIAL);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const result = await createPaciente(formData);
    setLoading(false);

    if (result.error) {
      setError(result.error);
      return;
    }

    setFormData(FORM_INICIAL);
    setOpen(false);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 rounded-lg bg-green px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90"
      >
        <Plus className="h-4 w-4" strokeWidth={2} />
        {t.novo}
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="absolute inset-0" onClick={() => setOpen(false)} aria-hidden="true" />

          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="novo-paciente-title"
            className="relative max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-xl bg-white p-5 shadow-lg sm:p-6"
          >
            <div className="mb-5 flex items-center justify-between">
              <h2 id="novo-paciente-title" className="text-lg font-semibold text-navy">
                {t.novo}
              </h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-md p-1 text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-neutral-600"
                aria-label={t.fechar}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="novo-paciente-nome" className="text-sm font-medium text-navy">
                    {t.campos.nome}
                  </label>
                  <input
                    id="novo-paciente-nome"
                    type="text"
                    required
                    value={formData.nome}
                    onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                    className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="novo-paciente-cpf" className="text-sm font-medium text-navy">
                    {t.campos.cpf}
                  </label>
                  <input
                    id="novo-paciente-cpf"
                    type="text"
                    value={formData.cpf}
                    onChange={(e) => setFormData({ ...formData, cpf: e.target.value })}
                    placeholder="000.000.000-00"
                    className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="novo-paciente-telefone" className="text-sm font-medium text-navy">
                    {t.campos.telefone}
                  </label>
                  <input
                    id="novo-paciente-telefone"
                    type="text"
                    value={formData.telefone}
                    onChange={(e) => setFormData({ ...formData, telefone: e.target.value })}
                    placeholder="(11) 99999-9999"
                    className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="novo-paciente-email" className="text-sm font-medium text-navy">
                    {t.campos.email}
                  </label>
                  <input
                    id="novo-paciente-email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="novo-paciente-nascimento" className="text-sm font-medium text-navy">
                    {t.campos.nascimento}
                  </label>
                  <input
                    id="novo-paciente-nascimento"
                    type="date"
                    value={formData.dataNascimento}
                    onChange={(e) => setFormData({ ...formData, dataNascimento: e.target.value })}
                    className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="novo-paciente-profissao" className="text-sm font-medium text-navy">
                    {t.campos.profissao}
                  </label>
                  <input
                    id="novo-paciente-profissao"
                    type="text"
                    value={formData.profissao}
                    onChange={(e) => setFormData({ ...formData, profissao: e.target.value })}
                    className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                  />
                </div>

                <ConvenioSelect
                  id="novo-paciente-convenio"
                  value={formData.convenioId}
                  onChange={(convenioId) => setFormData({ ...formData, convenioId })}
                  convenios={convenios}
                />

                {error && (
                  <p className="text-sm text-red" role="alert">
                    {error}
                  </p>
                )}
              </div>

              <div className="mt-6 flex gap-3">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  disabled={loading}
                  className="flex-1 rounded-lg border border-neutral-300 px-3 py-2 text-sm font-medium text-navy transition-colors hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {t.cancelar}
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 rounded-lg bg-green px-3 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? t.salvando : t.salvar}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
