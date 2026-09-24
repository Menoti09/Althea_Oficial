import type { AiContextData } from '@/types/ai-insights';

export type Severidade = 'verde' | 'amarelo' | 'vermelho';

export interface Alerta {
  id: string;
  titulo: string;
  severidade: Severidade;
  impactoReais: number;
  dados: Record<string, number | string>;
}

// Espelha o retorno de custoProcedimento(p, clinica) em lib/calculos.ts:132-160.
// Se os nomes de campo abaixo não baterem com o retorno real, não adaptar aqui —
// reportar a divergência antes de seguir.
export interface ProcedimentoCustoContext {
  id: string;
  nome: string;
  valorCobrado: number;
  material: number;
  laboratorio: number;
  profissional: number;
  overhead: number;
  /** material + laboratorio + profissional + overhead — não inclui taxa. */
  total: number;
  /** custoTaxa de margemLiquida(valorCobrado, total, taxaEfetivaMedia da clinica). */
  taxa: number;
}

export interface MixRecebimentoContext {
  estimado: Record<string, number>;
  real: Record<string, number>;
}

export interface PrecoConvenioContext {
  convenioId: string;
  convenioNome: string;
  procedimentoId: string;
  procedimentoNome: string;
  valorConvenio: number;
  /** Mesmo `total` de ProcedimentoCustoContext. Sem taxa: convênio paga por
   *  repasse, não passa pela maquininha. */
  custoTotal: number;
}

export interface MotorContext {
  ai: AiContextData;
  procedimentos: ProcedimentoCustoContext[];
  mixRecebimento: MixRecebimentoContext;
  precosConvenio: PrecoConvenioContext[];
}

export type Regra = (
  contexto: MotorContext,
  config?: Record<string, number>
) => Alerta[] | null;

export const LIMIARES = {
  desvioMinimoPercent: 15,
  taxaFaltaAlertaPercent: 20,
  desvioAltoPercent: 50,
} as const;
