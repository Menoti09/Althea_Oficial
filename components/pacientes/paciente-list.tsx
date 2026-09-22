"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight, Search } from "lucide-react";

interface Paciente {
  id: string;
  nome: string;
}

interface PacienteListProps {
  pacientes: Paciente[];
}

export function PacienteList({ pacientes }: PacienteListProps) {
  const [query, setQuery] = useState("");

  const pacientesFiltrados = useMemo(() => {
    const termo = query.trim().toLowerCase();
    if (!termo) return pacientes;
    return pacientes.filter((paciente) => paciente.nome.toLowerCase().includes(termo));
  }, [pacientes, query]);

  return (
    <div className="space-y-3">
      <div className="relative max-w-sm">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400"
          strokeWidth={2}
        />
        <input
          type="text"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Buscar paciente pelo nome..."
          className="w-full rounded-lg border border-neutral-300 py-2 pl-9 pr-3 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
        />
      </div>

      {pacientesFiltrados.length === 0 ? (
        <p className="rounded-2xl border border-neutral-200 bg-white px-4 py-8 text-center text-sm text-neutral-400 shadow-panel">
          Nenhum paciente encontrado para &quot;{query}&quot;.
        </p>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-panel">
          <ul className="divide-y divide-neutral-100">
            {pacientesFiltrados.map((paciente) => (
              <li key={paciente.id}>
                <Link
                  href={`/pacientes/${paciente.id}`}
                  className="flex items-center justify-between gap-2 px-4 py-3 transition-colors hover:bg-surface"
                >
                  <span className="font-medium text-navy">{paciente.nome}</span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-neutral-300" strokeWidth={2} />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
