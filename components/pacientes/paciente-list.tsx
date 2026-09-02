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
  const [expandedId, setExpandedId] = useState<string | null>(null);

  return (
    <div className="space-y-2">
      {pacientes.map((paciente) => (
        <div key={paciente.id} className="border border-neutral-200 rounded-lg overflow-hidden">
          <button
            onClick={() => setExpandedId(expandedId === paciente.id ? null : paciente.id)}
            className="w-full px-4 py-3 bg-white hover:bg-neutral-50 flex items-center justify-between transition"
          >
            <div className="text-left">
              <p className="font-medium text-navy">{paciente.nome}</p>
              <p className="text-sm text-neutral-500">{paciente.cpf}</p>
            </div>
            <ChevronDown
              size={20}
              className={`text-neutral-400 transition ${expandedId === paciente.id ? "rotate-180" : ""}`}
            />
          </button>

          {expandedId === paciente.id && (
            <div className="border-t border-neutral-200 bg-neutral-50 p-4">
              <div className="flex gap-4 mb-4 text-sm">
                <div>
                  <p className="text-neutral-500">Telefone</p>
                  <p className="font-medium text-navy">{paciente.telefone}</p>
                </div>
                <div>
                  <p className="text-neutral-500">E-mail</p>
                  <p className="font-medium text-navy">{paciente.email}</p>
                </div>
              </div>

              <div className="border-t border-neutral-200 pt-4 mt-4">
                <div className="flex gap-2 mb-4">
                  <button className="px-3 py-1 text-sm font-medium text-navy border-b-2 border-green">
                    Orçamentos
                  </button>
                  <button className="px-3 py-1 text-sm font-medium text-neutral-500 border-b-2 border-transparent hover:text-navy">
                    Débitos
                  </button>
                </div>

                <OrcamentosTab pacienteId={paciente.id} />
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
