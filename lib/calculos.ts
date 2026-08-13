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
}import { expect, it } from "vitest";
import { custoFixoPorHora, overheadProcedimento, custoProcedimento } from "./calculos";
