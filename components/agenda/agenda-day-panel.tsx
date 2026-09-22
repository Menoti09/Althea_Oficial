"use client";

import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatLongDateBR, formatTimeBR } from "@/lib/format";
import { STATUS_BADGE_CLASSES, STATUS_LABELS } from "@/lib/agenda/status";
import { NewAgendamentoButton } from "@/components/agenda/new-agendamento-button";
import { EditarAgendamentoButton } from "@/components/agenda/editar-agendamento-button";
import type {
  Agendamento,
  PacienteOption,
  ProcedimentoOption,
} from "@/types/agendamento";

interface AgendaDayPanelProps {
  day: string;
  agendamentos: Agendamento[];
  pacientes: PacienteOption[];
  procedimentos: ProcedimentoOption[];
  onClose: () => void;
}

export function AgendaDayPanel({
  day,
  agendamentos,
  pacientes,
  procedimentos,
  onClose,
}: AgendaDayPanelProps) {
  return (
    <div className="flex flex-col rounded-2xl border border-neutral-200 bg-white shadow-panel">
      <div className="flex items-center justify-between gap-2 border-b border-neutral-100 px-4 py-3">
        <h2 className="truncate text-sm font-semibold text-navy">
          {formatLongDateBR(day)}
        </h2>
        <div className="flex shrink-0 items-center gap-2">
          <NewAgendamentoButton
            pacientes={pacientes}
            procedimentos={procedimentos}
            lockedDate={day}
            label="Adicionar"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar painel"
            className="rounded-md p-1 text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-neutral-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="max-h-[360px] overflow-y-auto">
        {agendamentos.length === 0 ? (
          <div className="flex flex-col items-center gap-1 px-4 py-10 text-center">
            <p className="text-sm font-medium text-neutral-500">
              Nenhum agendamento neste período
            </p>
            <p className="max-w-[220px] text-xs text-neutral-400">
              Ao marcar um atendimento como realizado, a Althea gera o
              lançamento financeiro automaticamente.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-neutral-100">
            {agendamentos.map((agendamento) => (
              <li
                key={agendamento.id}
                className="flex items-center justify-between gap-3 px-4 py-3"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="shrink-0 text-sm font-semibold text-navy">
                    {formatTimeBR(agendamento.dataHora)}
                  </span>
                  <span className="truncate text-sm text-navy">
                    {agendamento.pacienteNome}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-xs font-medium",
                      STATUS_BADGE_CLASSES[agendamento.status]
                    )}
                  >
                    {STATUS_LABELS[agendamento.status]}
                  </span>
                  <EditarAgendamentoButton
                    agendamento={agendamento}
                    pacientes={pacientes}
                    procedimentos={procedimentos}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
