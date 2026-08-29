"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { createOrcamento } from "@/app/(dashboard)/orcamentos/actions";

interface PacienteOpcao {
  id: string;
  nome: string;
}

interface NovoOrcamentoButtonProps {
  pacientes: PacienteOpcao[];
}

export function NovoOrcamentoButton({ pacientes }: NovoOrcamentoButtonProps) {
  const router = useRouter();
  const [aberto, setAberto] = useState(false);
  const [pacienteId, setPacienteId] = useState("");
  const [descricao, setDescricao] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function fechar() {
    setAberto(false);
    setPacienteId("");
    setDescricao("");
    setError(null);
  }

  async function handleSubmit() {
    if (!pacienteId) {
      setError("Selecione o paciente.");
      return;
    }

    setSalvando(true);
    setError(null);

    const result = await createOrcamento({ pacienteId, descricao });

    setSalvando(false);

    if (result.error) {
      setError(result.error);
      return;
    }

    fechar();
    router.refresh();
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setAberto(true)}
        className="inline-flex items-center gap-2 rounded-lg bg-green px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90"
      >
        <Plus className="h-4 w-4" strokeWidth={1.75} />
        Novo orçamento
      </button>

      {aberto ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/40 px-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-lg">
            <h2 className="text-lg font-semibold text-navy">Novo orçamento</h2>
            <p className="mt-1 text-sm text-neutral-500">
              Os procedimentos são adicionados depois, dentro do orçamento.
            </p>

            <div className="mt-5 flex flex-col gap-4">
              <div>
                <label
                  htmlFor="paciente"
                  className="block text-sm font-medium text-navy"
                >
                  Paciente
                </label>
                <select
                  id="paciente"
                  value={pacienteId}
                  onChange={(e) => {
                    setPacienteId(e.target.value);
                    setError(null);
                  }}
                  className="mt-1.5 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none focus:border-navy"
                >
                  <option value="">Selecione…</option>
                  {pacientes.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nome}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="descricao"
                  className="block text-sm font-medium text-navy"
                >
                  Descrição{" "}
                  <span className="font-normal text-neutral-400">
                    (opcional)
                  </span>
                </label>
                <input
                  id="descricao"
                  type="text"
                  value={descricao}
                  onChange={(e) => setDescricao(e.target.value)}
                  placeholder="Plano de tratamento inicial"
                  className="mt-1.5 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none focus:border-navy"
                />
              </div>

              {error ? (
                <p className="text-sm text-red-600">{error}</p>
              ) : null}
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={fechar}
                disabled={salvando}
                className="rounded-lg px-4 py-2 text-sm font-medium text-neutral-600 transition-colors hover:bg-neutral-100"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                disabled={salvando}
                className="rounded-lg bg-green px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60"
              >
                {salvando ? "Criando…" : "Criar orçamento"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}