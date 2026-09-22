export function calculateVariation(
  current: number,
  previous: number
): number | null {
  if (previous <= 0) return null;
  return ((current - previous) / previous) * 100;
}

const TZ = "America/Sao_Paulo";

/** Partes de ano/mes/dia de um instante, no fuso da clinica. */
function partesLocais(d: Date) {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const [ano, mes, dia] = fmt.format(d).split("-").map(Number);
  return { ano, mes, dia };
}

/** Offset do fuso em minutos para um instante (SP: 180). */
function offsetMinutos(d: Date): number {
  const utc = new Date(d.toLocaleString("en-US", { timeZone: "UTC" }));
  const local = new Date(d.toLocaleString("en-US", { timeZone: TZ }));
  return (utc.getTime() - local.getTime()) / 60000;
}

/** Instante UTC correspondente a meia-noite local do 1o dia do mes,
 *  N meses atras. monthsAgo=0 e o mes corrente. */
export function monthBoundary(monthsAgo: number, ref: Date = new Date()): Date {
  const { ano, mes } = partesLocais(ref);
  const alvo = new Date(Date.UTC(ano, mes - 1 - monthsAgo, 1, 0, 0, 0));
  return new Date(alvo.getTime() + offsetMinutos(alvo) * 60000);
}

/** Data YYYY-MM-DD no fuso da clinica (para colunas `date`). */
export function toISODate(date: Date): string {
  const { ano, mes, dia } = partesLocais(date);
  return `${ano}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
}

/** Data de hoje (YYYY-MM-DD) no fuso da clinica — usar em vez de
 *  `new Date().toISOString().slice(0,10)`, que pega a data em UTC. */
export function todaySP(): string {
  return toISODate(new Date());
}

export type PeriodoFiltro = "este_mes" | "3_meses" | "6_meses" | "ano";

export const PERIODO_OPTIONS: { value: PeriodoFiltro; label: string }[] = [
  { value: "este_mes", label: "Este mês" },
  { value: "3_meses", label: "Últimos 3 meses" },
  { value: "6_meses", label: "Últimos 6 meses" },
  { value: "ano", label: "Este ano" },
];

export interface PeriodRange {
  /** Início do período (inclusive). */
  start: Date;
  /** Primeiro dia do mês seguinte ao atual (exclusive). */
  end: Date;
  /** Um Date (dia 1, meia-noite local) por mês do período, do mais antigo ao atual — pro gráfico. */
  months: Date[];
}

/** Limites de um período pré-definido, sempre ancorados no fuso da clinica
 *  via `monthBoundary` — nunca `Date.UTC` direto, que desalinha a fronteira
 *  do mês em relacao ao fuso de SP. */
export function getPeriodRange(periodo: PeriodoFiltro): PeriodRange {
  const end = monthBoundary(-1);

  let monthsBack: number;
  switch (periodo) {
    case "este_mes":
      monthsBack = 0;
      break;
    case "3_meses":
      monthsBack = 2;
      break;
    case "6_meses":
      monthsBack = 5;
      break;
    case "ano": {
      const { mes } = partesLocais(new Date());
      monthsBack = mes - 1;
      break;
    }
  }

  const start = monthBoundary(monthsBack);

  const months: Date[] = [];
  for (let i = monthsBack; i >= 0; i--) {
    months.push(monthBoundary(i));
  }

  return { start, end, months };
}

/** Custo fixo por hora de atendimento. */
export function custoFixoPorHora(
  custoFixoMensal: number | null,
  horasUteisMes: number | null
): number | null {
  if (!custoFixoMensal || !horasUteisMes || horasUteisMes <= 0) return null;
  return custoFixoMensal / horasUteisMes;
}

/** Overhead de um procedimento: rateio do custo fixo pelo tempo de cadeira. */
export function overheadProcedimento(
  custoFixoMensal: number | null,
  horasUteisMes: number | null,
  duracaoMinutos: number
): number | null {
  const porHora = custoFixoPorHora(custoFixoMensal, horasUteisMes);
  if (porHora === null || duracaoMinutos <= 0) return null;
  return porHora * (duracaoMinutos / 60);
}

export interface CustoProcedimento {
  material: number;
  laboratorio: number;
  profissional: number;
  overhead: number;
  total: number;
}

/** Decomposicao completa do custo. Retorna null se faltar base de overhead —
 *  margem sem overhead engana, entao a UI deve pedir os dados em vez de mentir. */
export function custoProcedimento(
  p: {
    custo_material: number | null;
    custo_laboratorio: number | null;
    custo_hora_profissional: number | null;
    duracao_minutos: number | null;
  },
  clinica: { custo_fixo_mensal: number | null; horas_uteis_mes: number | null }
): CustoProcedimento | null {
  const dur = p.duracao_minutos ?? 0;
  const overhead = overheadProcedimento(
    clinica.custo_fixo_mensal,
    clinica.horas_uteis_mes,
    dur
  );
  if (overhead === null) return null;

  const material = p.custo_material ?? 0;
  const laboratorio = p.custo_laboratorio ?? 0;
  const profissional = (p.custo_hora_profissional ?? 0) * (dur / 60);

  return {
    material,
    laboratorio,
    profissional,
    overhead,
    total: material + laboratorio + profissional + overhead,
  };
}

export interface ConfigTaxas {
  taxa_debito: number;
  taxa_credito_vista: number;
  taxa_credito_parcelado: number;
  usa_antecipacao: boolean;
  taxa_antecipacao: number;
  mix_dinheiro_pix: number;
  mix_debito: number;
  mix_credito_vista: number;
  mix_credito_parcelado: number;
}

/** Taxa efetiva media da adquirente, ponderada pelo mix de recebimento da
 *  clinica. mix_dinheiro_pix nao entra na conta (sem taxa). Com
 *  usa_antecipacao, soma taxa_antecipacao ponderada só pela fatia em cartao
 *  (debito + credito_vista + credito_parcelado) — antecipacao nao incide
 *  sobre dinheiro/PIX. */
export function taxaEfetivaMedia(config: ConfigTaxas): number {
  const taxaCartao =
    (config.mix_debito / 100) * config.taxa_debito +
    (config.mix_credito_vista / 100) * config.taxa_credito_vista +
    (config.mix_credito_parcelado / 100) * config.taxa_credito_parcelado;

  if (!config.usa_antecipacao) return taxaCartao;

  const mixCartao =
    config.mix_debito + config.mix_credito_vista + config.mix_credito_parcelado;

  return taxaCartao + (mixCartao / 100) * config.taxa_antecipacao;
}

/** Custo da maquininha sobre um valor cobrado. */
export function custoMaquininha(valor: number, taxaPercentual: number): number {
  return (valor * taxaPercentual) / 100;
}

export interface MargemLiquida {
  valorLiquido: number;
  custoTaxa: number;
  lucro: number;
  margemPercent: number | null;
}

/** Margem depois da taxa da maquininha. A taxa incide sobre o valor
 *  cobrado (receita), nunca sobre o custo do procedimento — por isso
 *  `custoTaxa` é subtraído de `valor` antes de descontar `custoProcedimento`,
 *  e não somado a ele. `margemPercent` é sobre o valor cobrado (mesma
 *  convenção de calcularMargemPercentual/custoProcedimento) e é `null`
 *  quando `valor <= 0`, pra não exibir margem enganosa. */
export function margemLiquida(
  valor: number,
  custoProcedimento: number,
  taxaPercentual: number
): MargemLiquida {
  const custoTaxa = custoMaquininha(valor, taxaPercentual);
  const valorLiquido = valor - custoTaxa;
  const lucro = valorLiquido - custoProcedimento;

  return {
    valorLiquido,
    custoTaxa,
    lucro,
    margemPercent: valor > 0 ? (lucro / valor) * 100 : null,
  };
}

export interface FaixaSimplesAnexoIII {
  faixa: number;
  tetoRbt12: number;
  aliquotaNominal: number;
  parcelaDeduzir: number;
}

/** Tabela do Anexo III do Simples Nacional (LC 155/2016, vigente desde
 *  01/2018) — anexo aplicável a serviços de saúde quando o Fator R (folha
 *  de pagamento / receita bruta dos últimos 12 meses) é >= 28%. Clínicas com
 *  folha menor caem no Anexo V, com alíquotas mais altas — não calculamos
 *  isso aqui por falta de dado de folha de pagamento no sistema. Alíquotas
 *  e faixas podem mudar por lei; sempre exibir como estimativa. */
export const FAIXAS_SIMPLES_ANEXO_III: FaixaSimplesAnexoIII[] = [
  { faixa: 1, tetoRbt12: 180_000, aliquotaNominal: 6.0, parcelaDeduzir: 0 },
  { faixa: 2, tetoRbt12: 360_000, aliquotaNominal: 11.2, parcelaDeduzir: 9_360 },
  { faixa: 3, tetoRbt12: 720_000, aliquotaNominal: 13.5, parcelaDeduzir: 17_640 },
  { faixa: 4, tetoRbt12: 1_800_000, aliquotaNominal: 16.0, parcelaDeduzir: 35_640 },
  { faixa: 5, tetoRbt12: 3_600_000, aliquotaNominal: 21.0, parcelaDeduzir: 125_640 },
  { faixa: 6, tetoRbt12: 4_800_000, aliquotaNominal: 33.0, parcelaDeduzir: 648_000 },
];

export interface EstimativaSimplesAnexoIII {
  faixa: FaixaSimplesAnexoIII;
  /** ((RBT12 * alíquota nominal) - parcela a deduzir) / RBT12 — a alíquota
   *  que de fato incide, sempre menor que a nominal da faixa. */
  aliquotaEfetivaPercent: number;
}

/** Estimativa de faixa/alíquota efetiva do Simples Nacional (Anexo III) a
 *  partir do faturamento bruto dos últimos 12 meses (RBT12). Retorna null
 *  se RBT12 <= 0 (sem base pra estimar) ou > R$4.800.000 (fora do Simples,
 *  teto do regime). */
export function estimarSimplesAnexoIII(
  rbt12: number
): EstimativaSimplesAnexoIII | null {
  if (rbt12 <= 0) return null;

  const faixa = FAIXAS_SIMPLES_ANEXO_III.find((f) => rbt12 <= f.tetoRbt12);
  if (!faixa) return null;

  const aliquotaEfetivaPercent =
    ((rbt12 * faixa.aliquotaNominal) / 100 - faixa.parcelaDeduzir) / rbt12 * 100;

  return { faixa, aliquotaEfetivaPercent };
}
