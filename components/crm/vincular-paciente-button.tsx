"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Link2 } from "lucide-react";
import { vincularPacienteAoLead } from "@/app/(dashboard)/crm/actions";
import { useT } from "@/components/i18n/i18n-provider";

interface PacienteOption {
  id: string;
  nome: string;
}

interface VincularPacienteButtonProps {
  leadId: string;
  pacientes: PacienteOption[];
}

/** Liga o lead a um paciente já cadastrado — sem isso as automações
 *  (agendamento criado, orçamento aprovado, primeira receita) não têm
 *  como saber que esse paciente veio desse lead. */
export function VincularPacienteButton({ leadId, pacientes }: VincularPacienteButtonProps) {
  const t = useT().crm;
  const nenhumPaciente = useT().agenda.nenhumPaciente;
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const filtrados = useMemo(() => {
    const termo = query.trim().toLowerCase();
    if (!termo) return pacientes.slice(0, 8);
    return pacientes.filter((p) => p.nome.toLowerCase().includes(termo)).slice(0, 8);
  }, [pacientes, query]);

  async function handleVincular(pacienteId: string) {
    setIsSubmitting(true);
    const result = await vincularPacienteAoLead(leadId, pacienteId);
    setIsSubmitting(false);

    if (result.error) {
      alert(`${t.erroPrefixo} ${result.error}`);
      return;
    }

    setOpen(false);
    setQuery("");
    router.refresh();
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          setOpen(true);
        }}
        className="flex items-center gap-1 text-[11px] font-medium text-neutral-400 hover:text-navy"
      >
        <Link2 size={11} />
        {t.vincular}
      </button>
    );
  }

  return (
    <div className="mt-1.5 rounded-md border border-neutral-200 bg-white p-1.5" onClick={(e) => e.stopPropagation()}>
      <input
        type="text"
        autoFocus
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={t.buscarPaciente}
        className="w-full rounded border border-neutral-300 px-2 py-1 text-xs text-navy outline-none focus:border-green"
      />
      <ul className="mt-1 max-h-28 overflow-y-auto">
        {filtrados.length === 0 ? (
          <li className="px-1 py-1 text-[11px] text-neutral-400">{nenhumPaciente}</li>
        ) : (
          filtrados.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => handleVincular(p.id)}
                className="block w-full truncate rounded px-1.5 py-1 text-left text-xs text-navy hover:bg-green/10 disabled:opacity-50"
              >
                {p.nome}
              </button>
            </li>
          ))
        )}
      </ul>
      <button
        type="button"
        onClick={() => setOpen(false)}
        className="mt-1 text-[11px] font-medium text-neutral-400 hover:text-neutral-600"
      >
        {t.cancelar}
      </button>
    </div>
  );
}
