"use client";

import type { DragEvent } from "react";
import { formatCurrency, formatDateTimeBR } from "@/lib/format";
import type { Agendamento } from "@/types/agendamento";

interface AgendamentoCardProps {
  agendamento: Agendamento;
  onDragStart: (event: DragEvent<HTMLDivElement>, id: string) => void;
}

export function AgendamentoCard({ agendamento, onDragStart }: AgendamentoCardProps) {
  return (
    <div
      draggable
      onDragStart={(event) => onDragStart(event, agendamento.id)}
      className="cursor-grab rounded-lg border border-neutral-200 bg-white p-3 shadow-sm transition-shadow hover:shadow-md active:cursor-grabbing"
    >
      <p className="truncate text-sm font-medium text-navy">
        {agendamento.pacienteNome}
      </p>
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
