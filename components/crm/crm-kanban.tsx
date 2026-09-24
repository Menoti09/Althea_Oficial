"use client";

import { useEffect, useMemo, useState, type DragEvent } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/format";
import {
  LEAD_STATUS_BADGE_CLASSES,
  LEAD_STATUS_LABELS,
  LEAD_STATUS_OPTIONS,
} from "@/lib/crm/config";
import { updateLeadStatus, vincularPacienteAoLead } from "@/app/(dashboard)/crm/actions";
import { createPaciente } from "@/app/(dashboard)/pacientes/actions";
import { LeadCard } from "@/components/crm/lead-card";
import type { Lead, LeadStatus } from "@/types/lead";

interface PacienteOption {
  id: string;
  nome: string;
}

interface CrmKanbanProps {
  leads: Lead[];
  pacientes: PacienteOption[];
}

export function CrmKanban({ leads, pacientes }: CrmKanbanProps) {
  const router = useRouter();
  const [items, setItems] = useState(leads);
  const [dragOverStatus, setDragOverStatus] = useState<LeadStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  // `leads` só serve de valor inicial pro useState acima — se o pai
  // buscar dados novos (ex.: depois de router.refresh() num create),
  // essa prop muda mas o state local não se atualiza sozinho. Resincroniza
  // aqui sempre que uma nova lista vier do server.
  useEffect(() => {
    setItems(leads);
  }, [leads]);

  const filtrados = useMemo(() => {
    const termo = query.trim().toLowerCase();
    if (!termo) return items;
    return items.filter((item) => item.nome.toLowerCase().includes(termo));
  }, [items, query]);

  const totalGeral = items.reduce((soma, item) => soma + (item.valorEstimado ?? 0), 0);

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

    if (newStatus === "convertido" && previousStatus !== "convertido" && !current.pacienteId) {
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
        } else if (pacienteResult.pacienteId) {
          // Guarda o vínculo de volta no lead — sem isso, as automações
          // (agendamento criado, orçamento aprovado, primeira receita)
          // não têm como saber que esse paciente veio desse lead.
          await vincularPacienteAoLead(id, pacienteResult.pacienteId);
          router.refresh();
        }
      }
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-neutral-200 bg-white px-4 py-3 shadow-panel">
        <div className="flex items-center gap-4">
          <span className="text-sm font-semibold text-navy">
            {items.length} negócio{items.length === 1 ? "" : "s"}
          </span>
          <span className="text-sm font-bold text-green-dark">{formatCurrency(totalGeral)}</span>
        </div>
        <div className="relative w-full max-w-xs">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400"
            strokeWidth={2}
          />
          <input
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar por nome..."
            className="w-full rounded-lg border border-neutral-300 py-1.5 pl-8 pr-3 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
          />
        </div>
      </div>

      {error && (
        <p className="text-sm text-red" role="alert">
          {error}
        </p>
      )}

      <div className="flex gap-4 overflow-x-auto pb-2">
        {LEAD_STATUS_OPTIONS.map((status) => {
          const columnItems = filtrados.filter((item) => item.status === status);
          const totalColuna = columnItems.reduce(
            (soma, item) => soma + (item.valorEstimado ?? 0),
            0
          );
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
                  "flex flex-col gap-1 rounded-t-xl border-b border-neutral-200 px-3 py-2",
                  LEAD_STATUS_BADGE_CLASSES[status]
                )}
              >
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold">
                    {LEAD_STATUS_LABELS[status]}
                  </span>
                  <span className="rounded-full bg-white/60 px-1.5 py-0.5 text-xs font-medium">
                    {columnItems.length}
                  </span>
                </div>
                {totalColuna > 0 && (
                  <span className="text-xs font-bold opacity-80">
                    {formatCurrency(totalColuna)}
                  </span>
                )}
              </div>

              <div className="flex max-h-[520px] flex-col gap-2 overflow-y-auto p-2">
                {columnItems.length === 0 ? (
                  <p className="px-2 py-6 text-center text-xs text-neutral-400">
                    Nenhum lead
                  </p>
                ) : (
                  columnItems.map((lead) => (
                    <LeadCard
                      key={lead.id}
                      lead={lead}
                      pacientes={pacientes}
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
