"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Plus, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { createLancamento } from "@/app/(dashboard)/financeiro/actions";
import type { LancamentoTipo } from "@/types/dashboard";

const CATEGORIAS = [
  "Consulta",
  "Procedimento",
  "Material",
  "Aluguel",
  "Salário",
  "Outro",
] as const;

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export function NewLancamentoButton() {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [tipo, setTipo] = useState<LancamentoTipo>("receita");
  const [descricao, setDescricao] = useState("");
  const [valor, setValor] = useState("");
  const [categoria, setCategoria] = useState<(typeof CATEGORIAS)[number]>(
    CATEGORIAS[0]
  );
  const [data, setData] = useState(todayISO());
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function resetForm() {
    setTipo("receita");
    setDescricao("");
    setValor("");
    setCategoria(CATEGORIAS[0]);
    setData(todayISO());
    setError(null);
  }

  function handleClose() {
    setIsOpen(false);
    resetForm();
  }

  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") handleClose();
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const valorNumerico = Number(valor.replace(",", "."));

    if (!descricao.trim()) {
      setError("Informe uma descrição.");
      return;
    }

    if (!Number.isFinite(valorNumerico) || valorNumerico <= 0) {
      setError("Informe um valor válido.");
      return;
    }

    setIsSubmitting(true);

    const result = await createLancamento({
      tipo,
      descricao: descricao.trim(),
      valor: valorNumerico,
      categoria,
      data,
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
        Novo lançamento
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="absolute inset-0" onClick={handleClose} aria-hidden="true" />

          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="new-lancamento-title"
            className="relative w-full max-w-md rounded-xl bg-white p-6 shadow-lg"
          >
            <div className="mb-5 flex items-center justify-between">
              <h2
                id="new-lancamento-title"
                className="text-lg font-semibold text-navy"
              >
                Novo lançamento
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
              <div className="grid grid-cols-2 gap-2 rounded-lg bg-neutral-100 p-1">
                <button
                  type="button"
                  onClick={() => setTipo("receita")}
                  className={cn(
                    "rounded-md py-2 text-sm font-medium transition-colors",
                    tipo === "receita"
                      ? "bg-white text-green shadow-sm"
                      : "text-neutral-500"
                  )}
                >
                  Receita
                </button>
                <button
                  type="button"
                  onClick={() => setTipo("despesa")}
                  className={cn(
                    "rounded-md py-2 text-sm font-medium transition-colors",
                    tipo === "despesa"
                      ? "bg-white text-red shadow-sm"
                      : "text-neutral-500"
                  )}
                >
                  Despesa
                </button>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="descricao"
                  className="text-sm font-medium text-navy"
                >
                  Descrição
                </label>
                <input
                  id="descricao"
                  type="text"
                  required
                  value={descricao}
                  onChange={(event) => setDescricao(event.target.value)}
                  className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                  placeholder="Ex.: Consulta - João Silva"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="valor"
                    className="text-sm font-medium text-navy"
                  >
                    Valor (R$)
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

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="data"
                    className="text-sm font-medium text-navy"
                  >
                    Data
                  </label>
                  <input
                    id="data"
                    type="date"
                    required
                    value={data}
                    onChange={(event) => setData(event.target.value)}
                    className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="categoria"
                  className="text-sm font-medium text-navy"
                >
                  Categoria
                </label>
                <select
                  id="categoria"
                  required
                  value={categoria}
                  onChange={(event) =>
                    setCategoria(event.target.value as (typeof CATEGORIAS)[number])
                  }
                  className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                >
                  {CATEGORIAS.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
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
        </div>
      )}
    </>
  );
}
