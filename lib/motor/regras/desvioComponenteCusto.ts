import { LIMIARES } from "../types";
import type { Alerta, ComponenteCusto, Regra } from "../types";

const COMPONENTES: readonly ComponenteCusto[] = [
  "material",
  "laboratorio",
  "profissional",
  "overhead",
  "taxa",
];

type Componente = ComponenteCusto;

/**
 * Regra de desvio relativo: pra cada componente de custo de um
 * procedimento, compara contra a média do mesmo componente nos OUTROS
 * procedimentos da clínica que também têm esse componente > 0. Usa
 * LIMIARES do motor — sem config por clínica.
 */
export const desvioComponenteCusto: Regra = (contexto) => {
  const { procedimentos } = contexto;

  if (procedimentos.length < 2) {
    return null;
  }

  const alertas: Alerta[] = [];

  for (const procedimento of procedimentos) {
    for (const componente of COMPONENTES) {
      const valorProcedimento = procedimento[componente];

      if (valorProcedimento === 0) continue;

      const pares = procedimentos.filter(
        (outro) => outro.id !== procedimento.id && outro[componente] > 0
      );

      if (pares.length === 0) continue;

      const mediaPares =
        pares.reduce((soma, par) => soma + par[componente], 0) / pares.length;

      const desvioPercent = ((valorProcedimento - mediaPares) / mediaPares) * 100;

      if (desvioPercent < LIMIARES.desvioMinimoPercent) continue;

      alertas.push({
        id: `desvio-${procedimento.id}-${componente}`,
        titulo: `${procedimento.nome}: ${componente} acima da média`,
        mensagem: { chave: "desvioComponente", procedimento: procedimento.nome, componente },
        severidade:
          desvioPercent >= LIMIARES.desvioAltoPercent ? "vermelho" : "amarelo",
        impactoReais: valorProcedimento - mediaPares,
        procedimentoId: procedimento.id,
        dados: {
          componente,
          valorProcedimento,
          mediaClinica: mediaPares,
          desvioPercent,
          tamanhoAmostraPares: pares.length,
        },
      });
    }
  }

  return alertas;
};

// Exportado só pra o teste conseguir montar fixtures tipadas sem repetir a lista.
export type { Componente };
