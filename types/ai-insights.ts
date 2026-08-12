export type AiAnaliseTipo = "radar" | "resumo" | "previsao";

export type AiSeveridade = "alta" | "media" | "baixa";

export interface RadarAlerta {
  titulo: string;
  descricao: string;
  severidade: AiSeveridade;
}

export interface AiApiResponse<T> {
  resultado: T | null;
  erro: string | null;
}

/** Dados agregados (sem nenhuma info de paciente) enviados pra cada análise. */
export interface RadarContextData {
  categoriasUltimos30Dias: { categoria: string; tipo: string; total: number }[];
  categoriasAnteriores30Dias: { categoria: string; tipo: string; total: number }[];
  receitaUltimos30Dias: number;
  receitaAnteriores30Dias: number;
  despesaUltimos30Dias: number;
  despesaAnteriores30Dias: number;
}

export interface ResumoContextData {
  mesReferencia: string;
  receitaMesAtual: number;
  despesaMesAtual: number;
  lucroMesAtual: number;
  receitaMesAnterior: number;
  despesaMesAnterior: number;
  consultasRealizadasMesAtual: number;
}

export interface PrevisaoContextData {
  saldoLiquidoUltimos30Dias: number;
  mediaReceitaDiaria30d: number;
  mediaDespesaDiaria30d: number;
  receitaConfirmadaProximos30Dias: number;
  quantidadeAgendamentosConfirmadosProximos30Dias: number;
  /** Calculado por nós (não pela IA) — a IA só explica esse número. */
  saldoProjetado30Dias: number;
}

export interface AiContextData {
  radar: RadarContextData;
  resumo: ResumoContextData;
  previsao: PrevisaoContextData;
}
