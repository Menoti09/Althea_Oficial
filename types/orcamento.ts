export type OrcamentoStatus = "aberto" | "aprovado" | "recusado";

export interface OrcamentoItem {
  id: string;
  orcamentoId: string;
  procedimentoId: string | null;
  descricao: string;
  quantidade: number;
  valorUnitario: number;
  createdAt: string;
}

export interface Orcamento {
  id: string;
  pacienteId: string;
  descricao: string | null;
  status: OrcamentoStatus;
  data: string;
  decididoEm: string | null;
  observacoes: string | null;
  createdAt: string;
}

/** Vem da view orcamentos_com_total. */
export interface OrcamentoComTotal extends Orcamento {
  valorTotal: number;
  qtdItens: number;
}