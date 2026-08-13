export type MargemTom = "green" | "amber" | "red";

/** >30% verde, 10-30% amber, <10% vermelho (inclui preço de venda inválido). */
export function getMargemTom(percentual: number | null): MargemTom {
  if (percentual === null) return "red";
  if (percentual > 30) return "green";
  if (percentual < 10) return "red";
  return "amber";
}
