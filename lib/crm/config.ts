import type { LeadOrigem, LeadStatus } from "@/types/lead";

export const LEAD_STATUS_OPTIONS: LeadStatus[] = [
  "contato_feito",
  "interesse_confirmado",
  "proposta_enviada",
  "convertido",
];

export const LEAD_STATUS_LABELS: Record<LeadStatus, string> = {
  contato_feito: "Contato feito",
  interesse_confirmado: "Interesse confirmado",
  proposta_enviada: "Proposta enviada",
  convertido: "Convertido",
};

/** Fundo suave + texto — usada nos headers das colunas do kanban. */
export const LEAD_STATUS_BADGE_CLASSES: Record<LeadStatus, string> = {
  contato_feito: "bg-neutral-100 text-neutral-600",
  interesse_confirmado: "bg-amber/10 text-amber",
  proposta_enviada: "bg-navy/10 text-navy",
  convertido: "bg-green/10 text-green",
};

export const LEAD_ORIGEM_OPTIONS: LeadOrigem[] = [
  "indicacao",
  "instagram",
  "google",
  "outro",
];

export const LEAD_ORIGEM_LABELS: Record<LeadOrigem, string> = {
  indicacao: "Indicação",
  instagram: "Instagram",
  google: "Google",
  outro: "Outro",
};
