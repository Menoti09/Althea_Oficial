"use client";

import { useEffect, useState, type DragEvent } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { useT } from "@/components/i18n/i18n-provider";
import {
  KANBAN_STATUSES,
  STATUS_BADGE_CLASSES,
} from "@/lib/agenda/status";
import { updateAgendamentoStatus } from "@/app/(dashboard)/agenda/actions";
import { AgendamentoCard } from "@/components/agenda/agendamento-card";
import { NewAgendamentoButton } from "@/components/agenda/new-agendamento-button";
import type {
  Agendamento,
  AgendamentoStatus,
  PacienteOption,
  ProcedimentoOption,
} from "@/types/agendamento";

interface AgendaKanbanProps {
  agendamentos: Agendamento[];
  pacientes: PacienteOption[];
  procedimentos: ProcedimentoOption[];
}

export function AgendaKanban({
  agendamentos,
  pacientes,
  procedimentos,
}: AgendaKanbanProps) {
  const t = useT().agenda;
  const router = useRouter();
  const [items, setItems] = useState(agendamentos);
  const [dragOverStatus, setDragOverStatus] = useState<AgendamentoStatus | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  // `agendamentos` só serve de valor inicial pro useState acima — se o pai
  // buscar dados novos (ex.: depois de router.refresh() ao criar um
  // agendamento pelo botão "+" da coluna), essa prop muda mas o state local
  // não se atualiza sozinho. Resincroniza aqui sempre que uma lista nova vier.
  useEffect(() => {
    setItems(agendamentos);
  }, [agendamentos]);

  function handleDragStart(event: DragEvent<HTMLDivElement>, id: string) {
    event.dataTransfer.setData("text/plain", id);
    event.dataTransfer.effectAllowed = "move";
  }

  async function handleDrop(
    event: DragEvent<HTMLDivElement>,
    newStatus: AgendamentoStatus
  ) {
    event.preventDefault();
    setDragOverStatus(null);

    const id = event.dataTransfer.getData("text/plain");
    const current = items.find((item) => item.id === id);
    if (!current || current.status === newStatus) return;

    const previousStatus = current.status;
    setError(null);
    setAviso(null);
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status: newStatus } : item))
    );

    const result = await updateAgendamentoStatus(id, newStatus);

    if (result.error) {
      setItems((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, status: previousStatus } : item
        )
      );
      setError(result.error);
      return;
    }

    if (result.aviso) {
      setAviso(result.aviso);
    }

    router.refresh();
  }

  return (
    <div className="flex flex-col gap-3">
      {error && (
        <p className="text-sm text-red" role="alert">
          {error}
        </p>
      )}
      {aviso && (
        <p className="text-sm text-amber" role="status">
          {aviso}
        </p>
      )}

      <div className="flex gap-4 overflow-x-auto pb-2">
        {KANBAN_STATUSES.map((status) => {
          const columnItems = items.filter((item) => item.status === status);
          const isDragOver = dragOverStatus === status;

          return (
            <div
              key={status}
              onDragOver={(event) => {
                event.preventDefault();
                setDragOverStatus(status);
              }}
              onDragLeave={() =>
                setDragOverStatus((current) => (current === status ? null : current))
              }
              onDrop={(event) => handleDrop(event, status)}
              className={cn(
                "flex w-64 shrink-0 flex-col rounded-xl border border-neutral-200 bg-neutral-50 transition-colors",
                isDragOver && "border-green ring-2 ring-green"
              )}
            >
              <div
                className={cn(
                  "flex items-center justify-between rounded-t-xl border-b border-neutral-200 px-3 py-2",
                  STATUS_BADGE_CLASSES[status]
                )}
              >
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold">
                    {t.status[status]}
                  </span>
                  <span className="rounded-full bg-white/60 px-1.5 py-0.5 text-xs font-medium">
                    {columnItems.length}
                  </span>
                </div>
                <NewAgendamentoButton
                  pacientes={pacientes}
                  procedimentos={procedimentos}
                  defaultStatus={status}
                />
              </div>

              <div className="flex max-h-[480px] flex-col gap-2 overflow-y-auto p-2">
                {columnItems.length === 0 ? (
                  <p className="px-2 py-6 text-center text-xs text-neutral-400">
                    {t.colunaVazia}
                  </p>
                ) : (
                  columnItems.map((agendamento) => (
                    <AgendamentoCard
                      key={agendamento.id}
                      agendamento={agendamento}
                      pacientes={pacientes}
                      procedimentos={procedimentos}
                      onDragStart={handleDragStart}
                    />
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
