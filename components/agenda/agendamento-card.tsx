"use client";

import type { DragEvent } from "react";
import { formatCurrency, formatDateTimeBR } from "@/lib/format";
import { EditarAgendamentoButton } from "@/components/agenda/editar-agendamento-button";
import type { Agendamento, PacienteOption, ProcedimentoOption } from "@/types/agendamento";

interface AgendamentoCardProps {
  agendamento: Agendamento;
  pacientes: PacienteOption[];
  procedimentos: ProcedimentoOption[];
  onDragStart: (event: DragEvent<HTMLDivElement>, id: string) => void;
}

export function AgendamentoCard({
  agendamento,
  pacientes,
  procedimentos,
  onDragStart,
}: AgendamentoCardProps) {
  return (
    <div
      draggable
      onDragStart={(event) => onDragStart(event, agendamento.id)}
      className="cursor-grab rounded-lg border border-neutral-200 bg-white p-3 shadow-sm transition-shadow hover:shadow-md active:cursor-grabbing"
    >
      <div className="flex items-start justify-between gap-1">
        <p className="truncate text-sm font-medium text-navy">
          {agendamento.pacienteNome}
        </p>
        <EditarAgendamentoButton
          agendamento={agendamento}
          pacientes={pacientes}
          procedimentos={procedimentos}
        />
      </div>
      <div className="mt-1.5 flex items-center justify-between gap-2 text-xs text-neutral-500">
        <span className="truncate">{formatDateTimeBR(agendamento.dataHora)}</span>
        {agendamento.valorCobrado !== null && (
          <span className="shrink-0 font-medium">
            {formatCurrency(agendamento.valorCobrado)}
          </span>
        )}
      </div>
    </div>
  );
}
