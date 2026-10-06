import type { Alerta, Regra } from "../types";
import { getMargemTom, MARGEM_SAUDAVEL_PERCENT } from "../../procedimentos/margem";

/**
 * Procedimento que ainda dá lucro, mas com margem bruta abaixo do saudável —
 * mesmos limites (e mesma cor) da tabela de Procedimentos. Prejuízo fica com
 * margemNegativa, pra não alertar duas vezes o mesmo procedimento.
 * impactoReais = quanto falta, por atendimento, pra chegar na margem saudável.
 */
export const margemBaixa: Regra = (contexto) => {
  if (contexto.procedimentos.length === 0) {
    return null;
  }

  return contexto.procedimentos.flatMap((procedimento): Alerta[] => {
    const { valorCobrado, total } = procedimento;
    if (valorCobrado <= 0 || total > valorCobrado) return [];

    const margemPercent = ((valorCobrado - total) / valorCobrado) * 100;
    const tom = getMargemTom(margemPercent);
    if (tom === "green") return [];

    const lucroSaudavel = valorCobrado * (MARGEM_SAUDAVEL_PERCENT / 100);
    const faltaParaSaudavel = lucroSaudavel - (valorCobrado - total);
    const percentTexto = margemPercent.toFixed(1).replace(".", ",");

    return [
      {
        id: `margem-baixa-${procedimento.id}`,
        titulo:
          tom === "red"
            ? `Margem crítica: ${procedimento.nome} (${percentTexto}%)`
            : `Margem baixa: ${procedimento.nome} (${percentTexto}%)`,
        mensagem: {
          chave: tom === "red" ? "margemCritica" : "margemBaixa",
          procedimento: procedimento.nome,
          percent: margemPercent,
        },
        severidade: tom === "red" ? "vermelho" : "amarelo",
        impactoReais: faltaParaSaudavel,
        procedimentoId: procedimento.id,
        dados: {
          valorCobrado,
          custoTotal: total,
          margemPercent,
          margemSaudavelPercent: MARGEM_SAUDAVEL_PERCENT,
        },
      },
    ];
  });
};
