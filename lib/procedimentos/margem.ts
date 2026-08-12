interface ProcedimentoCustos {
  custoMaterial: number;
  custoLaboratorio: number;
  duracaoMinutos: number;
  custoHoraProfissional: number;
}

/** Custo total = material + laboratório + (duração/60 × custo hora do profissional). */
export function calcularCustoTotal(procedimento: ProcedimentoCustos): number {
  const custoHoraProporcional =
    (procedimento.duracaoMinutos / 60) * procedimento.custoHoraProfissional;
  return (
    procedimento.custoMaterial + procedimento.custoLaboratorio + custoHoraProporcional
  );
}

/** Margem real (R$) = preço de venda - custo total. */
export function calcularMargemReal(
  procedimento: ProcedimentoCustos & { precoVenda: number }
): number {
  return procedimento.precoVenda - calcularCustoTotal(procedimento);
}

/** Margem percentual sobre o preço de venda, ou null se preço de venda for 0. */
export function calcularMargemPercentual(
  procedimento: ProcedimentoCustos & { precoVenda: number }
): number | null {
  if (procedimento.precoVenda <= 0) return null;
  return (calcularMargemReal(procedimento) / procedimento.precoVenda) * 100;
}

export type MargemTom = "green" | "amber" | "red";

/** >30% verde, 10-30% amber, <10% vermelho (inclui preço de venda inválido). */
export function getMargemTom(percentual: number | null): MargemTom {
  if (percentual === null) return "red";
  if (percentual > 30) return "green";
  if (percentual < 10) return "red";
  return "amber";
}
