"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { OrcamentosTab } from "./abas/orcamentos-tab";
import { DebitosTab } from "./abas/debitos-tab";

interface Paciente {
  id: string;
  nome: string;
  cpf: string;
  telefone: string;
  email: string;
}

export function PacienteList({ pacientes }: { pacientes: Paciente[] }) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"orcamentos" | "debitos">("orcamentos");

  return (
    <div className="space-y-2">
      {pacientes.map((paciente) => (
        <div key={paciente.id} className="border border-neutral-200 rounded-lg">
          <button onClick={() => setExpanded(expanded === paciente.id ? null : paciente.id)} className="w-full flex items-center justify-between p-4 hover:bg-neutral-50">
            <div className="text-left">
              <h3 className="font-medium text-navy">{paciente.nome}</h3>
              <p className="text-sm text-neutral-500">{paciente.cpf}</p>
            </div>
            <ChevronDown size={20} />
          </button>
          {expanded === paciente.id && (
            <div className="border-t border-neutral-200 p-4">
              <div className="mb-4 flex gap-2">
                <button onClick={() => setActiveTab("orcamentos")} className={activeTab === "orcamentos" ? "px-3 py-2 bg-green text-white rounded text-sm font-medium" : "px-3 py-2 bg-neutral-100 text-neutral-700 rounded text-sm font-medium"}>Orçamentos</button>
                <button onClick={() => setActiveTab("debitos")} className={activeTab === "debitos" ? "px-3 py-2 bg-green text-white rounded text-sm font-medium" : "px-3 py-2 bg-neutral-100 text-neutral-700 rounded text-sm font-medium"}>Débitos</button>
              </div>
              {activeTab === "orcamentos" && <OrcamentosTab pacienteId={paciente.id} />}
              {activeTab === "debitos" && <DebitosTab pacienteId={paciente.id} />}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}