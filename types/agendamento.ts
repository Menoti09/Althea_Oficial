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
  /** null = particular */
  convenioId: string | null;
}

export interface ProcedimentoOption {
  id: string;
  nome: string;
  precoVenda: number;
  /** convenioId -> valor pago pelo convênio */
  precosConvenio: Record<string, number>;
}

/** Preço do convênio do paciente quando cadastrado; senão, o particular. */
export function precoParaPaciente(
  procedimento: ProcedimentoOption,
  paciente: PacienteOption | undefined
): number {
  if (paciente?.convenioId) {
    const valorConvenio = procedimento.precosConvenio[paciente.convenioId];
    if (valorConvenio !== undefined) return valorConvenio;
  }
  return procedimento.precoVenda;
}
