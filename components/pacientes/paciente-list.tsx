"use client";

import { useState } from "react";
import { ChevronDown, Trash2 } from "lucide-react";
import { OrcamentosTab } from "./abas/orcamentos-tab";
import { DebitosTab } from "./abas/debitos-tab";
import { EditarPacienteButton } from "./editar-paciente-button";
import { deletePaciente } from "@/app/(dashboard)/pacientes/actions";

interface Paciente {
  id: string;
  nome: string;
  cpf?: string;
  telefone?: string;
  email?: string;
}

interface PacienteListProps {
  pacientes: Paciente[];
}

export function PacienteList({ pacientes }: PacienteListProps) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"orcamentos" | "debitos">("orcamentos");

  async function handleDelete(id: string, nome: string) {
    if (!confirm(`Tem certeza que quer deletar ${nome}?`)) {
      return;
    }

    const result = await deletePaciente(id);
    if (result.error) {
      alert(`Erro: ${result.error}`);
    }
  }

  return (
    <div className="space-y-3">
      {pacientes.map((paciente) => (
        <div key={paciente.id} className="rounded-2xl border border-neutral-200 bg-white shadow-panel">
          {/* Card Header - sempre visível */}
          <div
            className="p-4 flex items-center justify-between cursor-pointer transition-colors hover:bg-surface"
            onClick={() => setExpanded(expanded === paciente.id ? null : paciente.id)}
          >
            <div className="flex-1">
              <h3 className="font-bold text-gray-900">{paciente.nome}</h3>
              {paciente.cpf && <p className="text-sm text-gray-900">CPF: {paciente.cpf}</p>}
            </div>

            {/* Botões Editar e Deletar */}
            <div className="flex gap-2 mr-3" onClick={(e) => e.stopPropagation()}>
              <EditarPacienteButton paciente={paciente} />
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleDelete(paciente.id, paciente.nome);
                }}
                className="inline-flex items-center gap-2 px-3 py-1 text-sm font-medium text-red-700 hover:text-red-900 hover:bg-red-50 rounded"
              >
                <Trash2 size={16} color="#b91c1c" />
                Deletar
              </button>
            </div>

            {/* Ícone Expand */}
            <ChevronDown size={20} color="#111827" />
          </div>

          {/* Conteúdo Expandido */}
          {expanded === paciente.id && (
            <div className="border-t bg-gray-50 p-4">
              {/* Abas */}
              <div className="flex gap-4 mb-4 border-b">
                <button
                  onClick={() => setActiveTab("orcamentos")}
                  className={`pb-2 px-1 font-medium text-sm ${
                    activeTab === "orcamentos"
                      ? "text-blue-600 border-b-2 border-blue-600"
                      : "text-gray-900 hover:text-gray-900"
                  }`}
                >
                  Orçamentos
                </button>
                <button
                  onClick={() => setActiveTab("debitos")}
                  className={`pb-2 px-1 font-medium text-sm ${
                    activeTab === "debitos"
                      ? "text-blue-600 border-b-2 border-blue-600"
                      : "text-gray-900 hover:text-gray-900"
                  }`}
                >
                  Débitos
                </button>
              </div>

              {/* Conteúdo das Abas */}
              {activeTab === "orcamentos" && <OrcamentosTab pacienteId={paciente.id} />}
              {activeTab === "debitos" && <DebitosTab pacienteId={paciente.id} />}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}