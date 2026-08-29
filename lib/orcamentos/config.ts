import type { OrcamentoStatus } from "@/types/orcamento";

export const ORCAMENTO_STATUS_OPTIONS: OrcamentoStatus[] = [
  "aberto",
  "aprovado",
  "recusado",
];

export const ORCAMENTO_STATUS_LABELS: Record<OrcamentoStatus, string> = {
  aberto: "Em aberto",
  aprovado: "Aprovado",
  recusado: "Recusado",
};

/** Fundo suave + texto — mesmo padrão dos badges do CRM. */
export const ORCAMENTO_STATUS_BADGE_CLASSES: Record<OrcamentoStatus, string> = {
  aberto: "bg-amber/10 text-amber",
  aprovado: "bg-green/10 text-green",
  recusado: "bg-neutral-100 text-neutral-600",
};