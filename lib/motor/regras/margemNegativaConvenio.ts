import type { Regra } from "@/lib/motor/types";

/**
 * Convênio que paga menos do que o procedimento custa. Mesmo limiar fixo de
 * margemNegativa: prejuízo é sempre ruim, não depende de configuração.
 */
export const margemNegativaConvenio: Regra = (contexto) => {
  if (contexto.precosConvenio.length === 0) {
    return null;
  }

  return contexto.precosConvenio
    .filter((preco) => preco.custoTotal > preco.valorConvenio)
    .map((preco) => {
      const prejuizo = preco.custoTotal - preco.valorConvenio;

      return {
        id: `margem-negativa-convenio-${preco.convenioId}-${preco.procedimentoId}`,
        titulo: `${preco.convenioNome} paga abaixo do custo: ${preco.procedimentoNome}`,
        mensagem: {
          chave: "margemNegativaConvenio",
          convenio: preco.convenioNome,
          procedimento: preco.procedimentoNome,
        },
        severidade: "vermelho",
        impactoReais: prejuizo,
        procedimentoId: preco.procedimentoId,
        dados: {
          valorConvenio: preco.valorConvenio,
          custoTotal: preco.custoTotal,
          prejuizo,
        },
      };
    });
};
