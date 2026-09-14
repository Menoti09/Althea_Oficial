"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { createPaciente } from "@/app/(dashboard)/pacientes/actions";

export function NovoPacienteButton() {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    nome: "",
    cpf: "",
    telefone: "",
    email: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const result = await createPaciente(formData);
    setLoading(false);
    if (!result.error) {
      setFormData({ nome: "", cpf: "", telefone: "", email: "" });
      setOpen(false);
    } else {
      alert(result.error);
    }
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 bg-green text-white px-4 py-2 rounded-lg"
      >
        <Plus size={18} />
        Novo paciente
      </button>
      {open && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-xl font-bold text-navy mb-4">Novo paciente</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-1">Nome *</label>
                <input type="text" value={formData.nome} onChange={(e) => setFormData({ ...formData, nome: e.target.value })} required className="w-full border border-neutral-200 rounded px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-1">CPF</label>
                <input type="text" value={formData.cpf} onChange={(e) => setFormData({ ...formData, cpf: e.target.value })} placeholder="000.000.000-00" className="w-full border border-neutral-200 rounded px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-1">Telefone</label>
                <input type="text" value={formData.telefone} onChange={(e) => setFormData({ ...formData, telefone: e.target.value })} placeholder="(11) 99999-9999" className="w-full border border-neutral-200 rounded px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-1">E-mail</label>
                <input type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} className="w-full border border-neutral-200 rounded px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400" />
              </div>
              <div className="flex gap-3 pt-4">
                <button type="button" onClick={() => setOpen(false)} disabled={loading} className="flex-1 px-4 py-2 border border-neutral-200 rounded text-sm font-medium">Cancelar</button>
                <button type="submit" disabled={loading} className="flex-1 px-4 py-2 bg-green text-white rounded text-sm font-medium">{loading ? "Salvando..." : "Salvar"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
