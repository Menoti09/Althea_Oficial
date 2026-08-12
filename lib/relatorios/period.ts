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
  /** Um Date (dia 1) por mês do período, do mais antigo ao atual — pro gráfico. */
  months: Date[];
}

export function getPeriodRange(periodo: PeriodoFiltro): PeriodRange {
  const now = new Date();
  const currentMonthStart = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)
  );
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));

  let start: Date;
  switch (periodo) {
    case "este_mes":
      start = currentMonthStart;
      break;
    case "3_meses":
      start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 2, 1));
      break;
    case "6_meses":
      start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1));
      break;
    case "ano":
      start = new Date(Date.UTC(now.getUTCFullYear(), 0, 1));
      break;
  }

  const monthsBack =
    (currentMonthStart.getUTCFullYear() - start.getUTCFullYear()) * 12 +
    (currentMonthStart.getUTCMonth() - start.getUTCMonth());

  const months: Date[] = [];
  for (let i = monthsBack; i >= 0; i--) {
    months.push(
      new Date(
        Date.UTC(
          currentMonthStart.getUTCFullYear(),
          currentMonthStart.getUTCMonth() - i,
          1
        )
      )
    );
  }

  return { start, end, months };
}
