"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil } from "lucide-react";
import { updatePaciente } from "@/app/(dashboard)/pacientes/actions";

interface EditarPacienteButtonProps {
  paciente: {
    id: string;
    nome: string;
    cpf?: string;
    telefone?: string;
    email?: string;
  };
}

export function EditarPacienteButton({ paciente }: EditarPacienteButtonProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    nome: paciente.nome,
    cpf: paciente.cpf || "",
    telefone: paciente.telefone || "",
    email: paciente.email || "",
  });

  function abrir() {
    setFormData({
      nome: paciente.nome,
      cpf: paciente.cpf || "",
      telefone: paciente.telefone || "",
      email: paciente.email || "",
    });
    setOpen(true);
  }

  async function handleSave() {
    if (!formData.nome.trim()) {
      alert("Nome e obrigatorio.");
      return;
    }

    setLoading(true);
    const result = await updatePaciente(paciente.id, formData);
    setLoading(false);

    if (result.error) {
      alert(`Erro: ${result.error}`);
      return;
    }

    setOpen(false);
    router.refresh();
  }

  const inputClass =
    "w-full border border-gray-300 rounded px-3 py-2 text-gray-900 placeholder:text-gray-400";
  const labelClass = "block text-sm font-medium mb-1 text-gray-900";

  return (
    <>
      <button
        onClick={abrir}
        className="inline-flex items-center gap-2 px-3 py-1 text-sm font-medium rounded hover:bg-gray-100"
        style={{ color: "#111827" }}
      >
        <Pencil size={16} color="#111827" />
        Editar
      </button>

      {open && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-96 shadow-lg">
            <h2 className="text-xl font-bold mb-4 text-gray-900">Editar Paciente</h2>

            <div className="space-y-3">
              <div>
                <label className={labelClass}>Nome *</label>
                <input
                  type="text"
                  value={formData.nome}
                  onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>CPF</label>
                <input
                  type="text"
                  value={formData.cpf}
                  onChange={(e) => setFormData({ ...formData, cpf: e.target.value })}
                  className={inputClass}
                  placeholder="000.000.000-00"
                />
              </div>

              <div>
                <label className={labelClass}>Telefone</label>
                <input
                  type="text"
                  value={formData.telefone}
                  onChange={(e) => setFormData({ ...formData, telefone: e.target.value })}
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Email</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setOpen(false)}
                className="flex-1 px-4 py-2 border border-gray-300 rounded text-gray-900 font-medium hover:bg-gray-100"
              >
                Cancelar
              </button>
              <button
                onClick={handleSave}
                disabled={loading}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded font-medium hover:bg-blue-700 disabled:opacity-50"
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