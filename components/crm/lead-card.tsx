"use client";

import type { DragEvent } from "react";
import { formatDateFromTimestampBR } from "@/lib/format";
import { LEAD_ORIGEM_LABELS } from "@/lib/crm/config";
import type { Lead } from "@/types/lead";

interface LeadCardProps {
  lead: Lead;
  onDragStart: (event: DragEvent<HTMLDivElement>, id: string) => void;
}

export function LeadCard({ lead, onDragStart }: LeadCardProps) {
  return (
    <div
      draggable
      onDragStart={(event) => onDragStart(event, lead.id)}
      className="cursor-grab rounded-lg border border-neutral-200 bg-white p-3 shadow-sm transition-shadow hover:shadow-md active:cursor-grabbing"
    >
      <p className="truncate text-sm font-medium text-navy">{lead.nome}</p>
      {lead.telefone && (
        <p className="mt-0.5 truncate text-xs text-neutral-500">{lead.telefone}</p>
      )}
      <div className="mt-1.5 flex items-center justify-between gap-2">
        <span className="shrink-0 rounded-full bg-neutral-100 px-1.5 py-0.5 text-[10px] font-medium text-neutral-600">
          {LEAD_ORIGEM_LABELS[lead.origem]}
        </span>
        <span className="truncate text-xs text-neutral-500">
          {formatDateFromTimestampBR(lead.createdAt)}
        </span>
      </div>
    </div>
  );
}
