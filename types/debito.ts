export interface FormaPagamento {
  id: string;
  nome: string;
  taxaPercentual: number;
  prazoDias: number;
  ativo: boolean;
}

export interface DebitoPagamento {
  id: string;
  debitoId: string;
  formaPagamentoId: string | null;
  formaNome: string;
  valor: number;
  taxaPercentual: number;
  taxaValor: number;
  dataPagamento: string;
  dataRecebimento: string | null;
  lancamentoId: string | null;
  createdAt: string;
}

export interface Debito {
  id: string;
  pacienteId: string;
  orcamentoId: string | null;
  descricao: string;
  valor: number;
  vencimento: string | null;
  createdAt: string;
}

/** Vem da view debitos_com_saldo. */
export interface DebitoComSaldo extends Debito {
  valorPago: number;
  saldo: number;
  taxaTotal: number;
  qtdPagamentos: number;
}