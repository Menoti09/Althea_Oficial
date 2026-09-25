import { margemNegativa } from "./regras/margemNegativa";
import { desvioComponenteCusto } from "./regras/desvioComponenteCusto";
import { margemNegativaConvenio } from "./regras/margemNegativaConvenio";
import { margemBaixa } from "./regras/margemBaixa";
import type { Alerta, MotorContext, Regra } from "./types";

// Ordem = ordem de exibição. Adicionar uma regra nova aqui é o único passo
// pra ela aparecer no dashboard — nao precisa mexer em quem chama isso.
const REGRAS: Regra[] = [
  margemNegativa,
  margemNegativaConvenio,
  margemBaixa,
  desvioComponenteCusto,
];

export function executarRegras(contexto: MotorContext): Alerta[] {
  return REGRAS.flatMap((regra) => regra(contexto) ?? []);
}
