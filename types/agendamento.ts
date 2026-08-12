export type AgendamentoStatus =
  | "agendado"
  | "confirmado"
  | "realizado"
  | "cancelado"
  | "falta";

export interface Agendamento {
  id: string;
  pacienteId: string;
  pacienteNome: string;
  procedimentoId: string | null;
  procedimentoNome: string | null;
  dataHora: string;
  status: AgendamentoStatus;
  valorCobrado: number | null;
}

export interface PacienteOption {
  id: string;
  nome: string;
}

export interface ProcedimentoOption {
  id: string;
  nome: string;
  precoVenda: number;
}
