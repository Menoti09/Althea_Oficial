import type { AgendamentoStatus } from "@/types/agendamento";

/** Todos os status possíveis — usado no select do modal de criação. */
export const AGENDAMENTO_STATUS_OPTIONS: AgendamentoStatus[] = [
  "agendado",
  "confirmado",
  "realizado",
  "cancelado",
  "falta",
];

/**
 * Colunas exibidas no kanban — "cancelado" fica de fora (a pedido do
 * usuário, pra simplificar o board). Um agendamento com status "cancelado"
 * continua existindo normalmente no banco, só não aparece em nenhuma coluna.
 */
export const KANBAN_STATUSES: AgendamentoStatus[] = [
  "agendado",
  "confirmado",
  "realizado",
  "falta",
];

export const STATUS_LABELS: Record<AgendamentoStatus, string> = {
  agendado: "Agendado",
  confirmado: "Confirmado",
  realizado: "Realizado",
  cancelado: "Cancelado",
  falta: "Falta",
};

/** Fundo suave + texto — usada nos headers das colunas do kanban. */
export const STATUS_BADGE_CLASSES: Record<AgendamentoStatus, string> = {
  agendado: "bg-neutral-100 text-neutral-600",
  confirmado: "bg-green/10 text-green",
  realizado: "bg-navy/10 text-navy",
  cancelado: "bg-red/10 text-red",
  falta: "bg-amber/10 text-amber",
};
