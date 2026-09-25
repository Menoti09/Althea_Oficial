export type LancamentoTipo = "receita" | "despesa";

export type FormaPagamento =
  | "dinheiro_pix"
  | "debito"
  | "credito_vista"
  | "credito_parcelado";

export interface Lancamento {
  id: string;
  tipo: LancamentoTipo;
  categoria: string;
  descricao: string | null;
  valor: number;
  data: string;
  formaPagamento: FormaPagamento | null;
  parcelas: number | null;
}

export type AgendamentoStatus =
  | "agendado"
  | "confirmado"
  | "concluido"
  | "cancelado";

export interface MonthlyTotal {
  month: string;
  monthIndex: number;
  receita: number;
  despesa: number;
}

export interface SummaryMetric {
  value: number;
  variation: number | null;
}

export interface PrimeirosPassosStatus {
  custoFixoConfigurado: boolean;
  procedimentosCadastrados: boolean;
  lancamentosRegistrados: boolean;
}

export interface DashboardData {
  hasData: boolean;
  primeirosPassos: PrimeirosPassosStatus;
  receitaMes: SummaryMetric;
  despesasMes: SummaryMetric;
  lucroLiquido: SummaryMetric;
  consultasRealizadas: SummaryMetric;
  chartData: MonthlyTotal[];
  recentLancamentos: Lancamento[];
}
