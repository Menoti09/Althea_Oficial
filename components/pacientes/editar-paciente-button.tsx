"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, X } from "lucide-react";
import { updatePaciente } from "@/app/(dashboard)/pacientes/actions";

interface EditarPacienteButtonProps {
  paciente: {
    id: string;
    nome: string;
    cpf?: string;
    telefone?: string;
    email?: string;
    dataNascimento?: string;
    convenio?: string;
  };
}

export function EditarPacienteButton({ paciente }: EditarPacienteButtonProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    nome: paciente.nome,
    cpf: paciente.cpf || "",
    telefone: paciente.telefone || "",
    email: paciente.email || "",
    dataNascimento: paciente.dataNascimento || "",
    convenio: paciente.convenio || "",
  });

  function abrir() {
    setFormData({
      nome: paciente.nome,
      cpf: paciente.cpf || "",
      telefone: paciente.telefone || "",
      email: paciente.email || "",
      dataNascimento: paciente.dataNascimento || "",
      convenio: paciente.convenio || "",
    });
    setError(null);
    setOpen(true);
  }

  async function handleSave() {
    if (!formData.nome.trim()) {
      setError("Nome é obrigatório.");
      return;
    }

    setError(null);
    setLoading(true);
    const result = await updatePaciente(paciente.id, formData);
    setLoading(false);

    if (result.error) {
      setError(result.error);
      return;
    }

    setOpen(false);
    router.refresh();
  }

  return (
    <>
      <button
        type="button"
        onClick={abrir}
        className="flex items-center gap-2 rounded-lg border border-neutral-300 px-3 py-1.5 text-sm font-medium text-navy transition-colors hover:bg-neutral-100"
      >
        <Pencil className="h-3.5 w-3.5" strokeWidth={2} />
        Editar
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="absolute inset-0" onClick={() => setOpen(false)} aria-hidden="true" />

          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="editar-paciente-title"
            className="relative w-full max-w-md rounded-xl bg-white p-6 shadow-lg"
          >
            <div className="mb-5 flex items-center justify-between">
              <h2 id="editar-paciente-title" className="text-lg font-semibold text-navy">
                Editar paciente
              </h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-md p-1 text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-neutral-600"
                aria-label="Fechar"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="edit-paciente-nome" className="text-sm font-medium text-navy">
                  Nome *
                </label>
                <input
                  id="edit-paciente-nome"
                  type="text"
                  value={formData.nome}
                  onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                  className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="edit-paciente-cpf" className="text-sm font-medium text-navy">
                  CPF
                </label>
                <input
                  id="edit-paciente-cpf"
                  type="text"
                  value={formData.cpf}
                  onChange={(e) => setFormData({ ...formData, cpf: e.target.value })}
                  className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                  placeholder="000.000.000-00"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="edit-paciente-telefone" className="text-sm font-medium text-navy">
                  Telefone
                </label>
                <input
                  id="edit-paciente-telefone"
                  type="text"
                  value={formData.telefone}
                  onChange={(e) => setFormData({ ...formData, telefone: e.target.value })}
                  className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="edit-paciente-email" className="text-sm font-medium text-navy">
                  E-mail
                </label>
                <input
                  id="edit-paciente-email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="edit-paciente-nascimento" className="text-sm font-medium text-navy">
                  Data de nascimento
                </label>
                <input
                  id="edit-paciente-nascimento"
                  type="date"
                  value={formData.dataNascimento}
                  onChange={(e) => setFormData({ ...formData, dataNascimento: e.target.value })}
                  className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="edit-paciente-convenio" className="text-sm font-medium text-navy">
                  Convênio
                </label>
                <input
                  id="edit-paciente-convenio"
                  type="text"
                  value={formData.convenio}
                  onChange={(e) => setFormData({ ...formData, convenio: e.target.value })}
                  className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                  placeholder="Particular, Unimed, Bradesco Saúde..."
                />
              </div>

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
                className="flex-1 rounded-lg border border-neutral-300 px-3 py-2 text-sm font-medium text-navy transition-colors hover:bg-neutral-100"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={loading}
                className="flex-1 rounded-lg bg-green px-3 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Salvando..." : "Salvar"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
