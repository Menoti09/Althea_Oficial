"use client";

import type { DragEvent } from "react";
import { Phone, UserCheck } from "lucide-react";
import { formatCurrency } from "@/lib/format";
import { useT } from "@/components/i18n/i18n-provider";
import { VincularPacienteButton } from "@/components/crm/vincular-paciente-button";
import type { Lead } from "@/types/lead";

interface PacienteOption {
  id: string;
  nome: string;
}

interface LeadCardProps {
  lead: Lead;
  pacientes: PacienteOption[];
  onDragStart: (event: DragEvent<HTMLDivElement>, id: string) => void;
}

export function LeadCard({ lead, pacientes, onDragStart }: LeadCardProps) {
  const t = useT().crm;
  return (
    <div
      draggable
      onDragStart={(event) => onDragStart(event, lead.id)}
      className="cursor-grab rounded-lg border border-neutral-200 bg-white p-3 shadow-sm transition-shadow hover:shadow-md active:cursor-grabbing"
    >
      <div className="flex items-start justify-between gap-1">
        <p className="truncate text-sm font-medium text-navy">{lead.nome}</p>
        {lead.valorEstimado !== null && (
          <span className="shrink-0 text-xs font-bold text-green-dark">
            {formatCurrency(lead.valorEstimado)}
          </span>
        )}
      </div>

      {lead.telefone && (
        <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-neutral-500">
          <Phone size={10} />
          {lead.telefone}
        </p>
      )}

      <div className="mt-1.5 flex items-center justify-between gap-2">
        <span className="shrink-0 rounded-full bg-neutral-100 px-1.5 py-0.5 text-[10px] font-medium text-neutral-600">
          {t.origens[lead.origem]}
        </span>
        {lead.pacienteId && (
          <span className="flex shrink-0 items-center gap-1 text-[10px] font-medium text-green-dark">
            <UserCheck size={11} />
            {t.pacienteVinculado}
          </span>
        )}
      </div>

      {!lead.pacienteId && (
        <div className="mt-1.5">
          <VincularPacienteButton leadId={lead.id} pacientes={pacientes} />
        </div>
      )}
    </div>
  );
}
