"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { formatDateBR } from "@/lib/format";
import type { Paciente } from "@/types/paciente";

interface PacientesListProps {
  pacientes: Paciente[];
}

export function PacientesList({ pacientes }: PacientesListProps) {
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return pacientes;
    return pacientes.filter((paciente) =>
      paciente.nome.toLowerCase().includes(query)
    );
  }, [pacientes, search]);

  return (
    <div className="flex flex-col gap-4">
      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
        <input
          type="text"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Buscar paciente por nome..."
          className="w-full rounded-lg border border-neutral-300 py-2 pl-9 pr-3 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
        />
      </div>

      <div className="rounded-xl border border-neutral-200 bg-white shadow-sm">
        {filtered.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-neutral-400">
            Nenhum paciente encontrado para &ldquo;{search}&rdquo;.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-neutral-100 text-xs font-medium uppercase tracking-wide text-neutral-400">
                  <th className="px-5 py-3">Nome</th>
                  <th className="px-5 py-3">Telefone</th>
                  <th className="px-5 py-3">E-mail</th>
                  <th className="px-5 py-3">Data de nascimento</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {filtered.map((paciente) => (
                  <tr key={paciente.id}>
                    <td className="px-5 py-3 font-medium text-navy">
                      {paciente.nome}
                    </td>
                    <td className="px-5 py-3 text-neutral-500">
                      {paciente.telefone || "—"}
                    </td>
                    <td className="px-5 py-3 text-neutral-500">
                      {paciente.email || "—"}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-neutral-500">
                      {paciente.dataNascimento
                        ? formatDateBR(paciente.dataNascimento)
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
