import type { Locale } from "@/lib/i18n/config";

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("pt-BR").format(value);
}

export function formatVariation(variation: number): string {
  const sign = variation > 0 ? "+" : "";
  return `${sign}${variation.toFixed(1)}%`;
}

/**
 * Formata uma data (coluna `date` do Postgres, "YYYY-MM-DD") como "DD/MM/YYYY".
 * Usa fatiamento de string em vez de `Date`/`Intl` de propósito: colunas `date`
 * não têm fuso horário, e passar por `new Date(str)` + timezone local do
 * runtime pode exibir o dia errado (ex.: servidor em UTC-3).
 */
export function formatDateBR(isoDate: string): string {
  const [year, month, day] = isoDate.slice(0, 10).split("-");
  return `${day}/${month}/${year}`;
}

/** Mesma lógica de `formatDateBR`, mas sem o ano (ex.: "20/05"). */
export function formatShortDateBR(isoDate: string): string {
  const [, month, day] = isoDate.slice(0, 10).split("-");
  return `${day}/${month}`;
}

/** Formata o horário (hora local do navegador) de um timestamp ISO, ex.: "14:30". */
export function formatTimeBR(isoDateTime: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(isoDateTime));
}

/**
 * Formata só a data (dia/mês/ano) de um timestamp real (`timestamptz`, ex.:
 * `created_at`), convertendo para o fuso horário local do navegador.
 * Diferente de `formatDateBR`: aquela é pra colunas `date` puras (sem fuso,
 * fatiamento de string); esta é pra timestamps de verdade, onde converter
 * pro fuso local é o comportamento correto.
 */
export function formatDateFromTimestampBR(isoDateTime: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(isoDateTime));
}

/** Formata data + hora (hora local do navegador) de um timestamp ISO, ex.: "22/08 às 10:30". */
export function formatDateTimeBR(isoDateTime: string): string {
  const date = new Date(isoDateTime);
  const datePart = new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
  }).format(date);
  const timePart = new Intl.DateTimeFormat("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
  return `${datePart} às ${timePart}`;
}

const MONTH_NAMES_BR = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

/** Nome do mês (0 = Janeiro). */
export function monthNameBR(monthIndexZeroBased: number): string {
  return MONTH_NAMES_BR[monthIndexZeroBased];
}

const MONTH_NAMES_EN = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/** Nome do mês no idioma da interface. Moeda e datas numéricas continuam
 *  no formato brasileiro nos dois idiomas. */
export function monthName(monthIndexZeroBased: number, locale: Locale): string {
  return (locale === "en" ? MONTH_NAMES_EN : MONTH_NAMES_BR)[monthIndexZeroBased];
}

/**
 * Formata uma data "YYYY-MM-DD" por extenso, ex.: "10 de agosto de 2026".
 * Mesmo cuidado de fuso horário de `formatDateBR` — sem `Date`/`Intl`.
 */
export function formatLongDateBR(isoDate: string): string {
  const [year, month, day] = isoDate.slice(0, 10).split("-").map(Number);
  return `${day} de ${MONTH_NAMES_BR[month - 1].toLowerCase()} de ${year}`;
}

/** formatLongDateBR no idioma da interface ("August 10, 2026" em inglês). */
export function formatLongDate(isoDate: string, locale: Locale): string {
  if (locale !== "en") return formatLongDateBR(isoDate);
  const [year, month, day] = isoDate.slice(0, 10).split("-").map(Number);
  return `${MONTH_NAMES_EN[month - 1]} ${day}, ${year}`;
}
