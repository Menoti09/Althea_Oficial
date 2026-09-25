"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Plus, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { createNotaFiscal } from "@/app/(dashboard)/notas-fiscais/actions";
import { useT, useTraduzErro } from "@/components/i18n/i18n-provider";

interface Paciente {
  id: string;
  nome: string;
}

export function NovaNotaButton() {
  const t = useT().notas;
  const tr = useTraduzErro();
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [pacientes, setPacientes] = useState<Paciente[]>([]);
  const [pacienteId, setPacienteId] = useState("");
  const [descricao, setDescricao] = useState("");
  const [valor, setValor] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    async function fetchPacientes() {
      const supabase = createClient();
      const { data } = await supabase
        .from("pacientes")
        .select("id, nome")
        .order("nome", { ascending: true });
      setPacientes(data || []);
    }
    fetchPacientes();
  }, [isOpen]);

  function handleClose() {
    setIsOpen(false);
    setPacienteId("");
    setDescricao("");
    setValor("");
    setError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const valorNumerico = Number(valor.replace(",", "."));
    if (!descricao.trim()) {
      setError(tr("Informe uma descrição."));
      return;
    }
    if (!Number.isFinite(valorNumerico) || valorNumerico <= 0) {
      setError(tr("Informe um valor válido."));
      return;
    }

    setIsSubmitting(true);
    const result = await createNotaFiscal({
      descricao: descricao.trim(),
      valor: valorNumerico,
      pacienteId: pacienteId || null,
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
        {t.registrar}
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="absolute inset-0" onClick={handleClose} aria-hidden="true" />

          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="nova-nota-title"
            className="relative max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-xl bg-white p-5 shadow-lg sm:p-6"
          >
            <div className="mb-2 flex items-center justify-between">
              <h2 id="nova-nota-title" className="text-lg font-semibold text-navy">
                Registrar nota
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
            <p className="mb-5 text-xs text-neutral-500">
              {t.modalAviso}
            </p>

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="paciente" className="text-sm font-medium text-navy">
                  {t.pacienteOpcional}
                </label>
                <select
                  id="paciente"
                  value={pacienteId}
                  onChange={(event) => setPacienteId(event.target.value)}
                  className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                >
                  <option value="">{t.naoVincular}</option>
                  {pacientes.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nome}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="descricao" className="text-sm font-medium text-navy">
                  {t.descricao}
                </label>
                <input
                  id="descricao"
                  type="text"
                  required
                  value={descricao}
                  onChange={(event) => setDescricao(event.target.value)}
                  className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                  placeholder={t.descricaoPh}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="valor" className="text-sm font-medium text-navy">
                  {t.valor}
                </label>
                <input
                  id="valor"
                  type="text"
                  inputMode="decimal"
                  required
                  value={valor}
                  onChange={(event) => setValor(event.target.value)}
                  className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                  placeholder="0,00"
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
