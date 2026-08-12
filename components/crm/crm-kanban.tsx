"use client";

import { useEffect, useState, type DragEvent } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LEAD_STATUS_BADGE_CLASSES,
  LEAD_STATUS_LABELS,
  LEAD_STATUS_OPTIONS,
} from "@/lib/crm/config";
import { updateLeadStatus } from "@/app/(dashboard)/crm/actions";
import { createPaciente } from "@/app/(dashboard)/pacientes/actions";
import { LeadCard } from "@/components/crm/lead-card";
import type { Lead, LeadStatus } from "@/types/lead";

interface CrmKanbanProps {
  leads: Lead[];
}

export function CrmKanban({ leads }: CrmKanbanProps) {
  const router = useRouter();
  const [items, setItems] = useState(leads);
  const [dragOverStatus, setDragOverStatus] = useState<LeadStatus | null>(null);
  const [error, setError] = useState<string | null>(null);

  // `leads` só serve de valor inicial pro useState acima — se o pai
  // buscar dados novos (ex.: depois de router.refresh() num create),
  // essa prop muda mas o state local não se atualiza sozinho. Resincroniza
  // aqui sempre que uma nova lista vier do server.
  useEffect(() => {
    setItems(leads);
  }, [leads]);

  function handleDragStart(event: DragEvent<HTMLDivElement>, id: string) {
    event.dataTransfer.setData("text/plain", id);
    event.dataTransfer.effectAllowed = "move";
  }

  async function handleDrop(event: DragEvent<HTMLDivElement>, newStatus: LeadStatus) {
    event.preventDefault();
    setDragOverStatus(null);

    const id = event.dataTransfer.getData("text/plain");
    const current = items.find((item) => item.id === id);
    if (!current || current.status === newStatus) return;

    const previousStatus = current.status;
    setError(null);
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status: newStatus } : item))
    );

    const result = await updateLeadStatus(id, newStatus);

    if (result.error) {
      setItems((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, status: previousStatus } : item
        )
      );
      setError(result.error);
      return;
    }

    router.refresh();

    if (newStatus === "convertido" && previousStatus !== "convertido") {
      const shouldCreatePaciente = window.confirm(
        `Criar um paciente para "${current.nome}" automaticamente?`
      );

      if (shouldCreatePaciente) {
        const pacienteResult = await createPaciente({
          nome: current.nome,
          telefone: current.telefone ?? "",
          email: current.email ?? "",
          dataNascimento: "",
        });

        if (pacienteResult.error) {
          setError(pacienteResult.error);
        } else {
          router.refresh();
        }
      }
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {error && (
        <p className="text-sm text-red" role="alert">
          {error}
        </p>
      )}

      <div className="flex gap-4 overflow-x-auto pb-2">
        {LEAD_STATUS_OPTIONS.map((status) => {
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
                  "flex items-center gap-2 rounded-t-xl border-b border-neutral-200 px-3 py-2",
                  LEAD_STATUS_BADGE_CLASSES[status]
                )}
              >
                <span className="text-sm font-semibold">
                  {LEAD_STATUS_LABELS[status]}
                </span>
                <span className="rounded-full bg-white/60 px-1.5 py-0.5 text-xs font-medium">
                  {columnItems.length}
                </span>
              </div>

              <div className="flex max-h-[520px] flex-col gap-2 overflow-y-auto p-2">
                {columnItems.length === 0 ? (
                  <p className="px-2 py-6 text-center text-xs text-neutral-400">
                    Nenhum lead
                  </p>
                ) : (
                  columnItems.map((lead) => (
                    <LeadCard key={lead.id} lead={lead} onDragStart={handleDragStart} />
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
