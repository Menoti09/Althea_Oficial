import type { Regra } from "@/lib/motor/types";

/**
 * Regra de limiar fixo: margem negativa é sempre ruim, não depende de
 * configuração por clínica. Reporta prejuízo por ocorrência do
 * procedimento (não multiplica por volume — o contexto não tem essa
 * contagem hoje).
 */
export const margemNegativa: Regra = (contexto) => {
  if (contexto.procedimentos.length === 0) {
    // Sem procedimentos com overhead configurado — dado insuficiente,
    // não é "nenhum problema encontrado".
    return null;
  }

  const negativos = contexto.procedimentos.filter(
    (procedimento) => procedimento.total > procedimento.valorCobrado
  );

  return negativos.map((procedimento) => {
    const prejuizo = procedimento.total - procedimento.valorCobrado;

    return {
      id: `margem-negativa-${procedimento.id}`,
      titulo: `Margem negativa: ${procedimento.nome}`,
      mensagem: { chave: "margemNegativa", procedimento: procedimento.nome },
      severidade: "vermelho",
      impactoReais: prejuizo,
      procedimentoId: procedimento.id,
      dados: {
        valorCobrado: procedimento.valorCobrado,
        custoTotal: procedimento.total,
        prejuizo,
      },
    };
  });
};
