export type MargemTom = "green" | "amber" | "red";

/** Fonte única dos limites de margem bruta — usada pela cor da tabela de
 *  procedimentos e pela regra margemBaixa do Motor, pra os dois nunca
 *  discordarem. */
export const MARGEM_SAUDAVEL_PERCENT = 30;
export const MARGEM_CRITICA_PERCENT = 10;

/** >30% verde, 10-30% amber, <10% vermelho (inclui preço de venda inválido). */
export function getMargemTom(percentual: number | null): MargemTom {
  if (percentual === null) return "red";
  if (percentual > MARGEM_SAUDAVEL_PERCENT) return "green";
  if (percentual < MARGEM_CRITICA_PERCENT) return "red";
  return "amber";
}
