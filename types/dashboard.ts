export type LancamentoTipo = "receita" | "despesa";

export interface Lancamento {
  id: string;
  tipo: LancamentoTipo;
  categoria: string;
  descricao: string | null;
  valor: number;
  data: string;
}

export type AgendamentoStatus =
  | "agendado"
  | "confirmado"
  | "concluido"
  | "cancelado";

export interface MonthlyTotal {
  month: string;
  receita: number;
  despesa: number;
}

export interface SummaryMetric {
  value: number;
  variation: number | null;
}

export interface DashboardData {
  hasData: boolean;
  receitaMes: SummaryMetric;
  despesasMes: SummaryMetric;
  lucroLiquido: SummaryMetric;
  consultasRealizadas: SummaryMetric;
  chartData: MonthlyTotal[];
  recentLancamentos: Lancamento[];
}
