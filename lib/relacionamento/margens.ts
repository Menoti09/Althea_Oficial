import { custoProcedimento, margemLiquida } from "../calculos";
import { MARGEM_SAUDAVEL_PERCENT } from "../procedimentos/margem";

/**
 * Ranking de margem por procedimento, cruzado com o volume real de
 * atendimentos — é o que diz o que vale divulgar (margem alta, pouca saída)
 * e o que precisa de preço novo antes de qualquer campanha (margem baixa,
 * muita saída). Margem bruta sobre o preço de venda, mesma régua do Radar.
 */

export const DIAS_PERIODO_MARGENS = 90;

export type Quadrante = "carroChefe" | "promover" | "revisarPreco" | "avaliar";

export const QUADRANTES: readonly Quadrante[] = ["carroChefe", "promover", "revisarPreco", "avaliar"];

export interface ProcedimentoBase {
  id: string;
  nome: string;
  precoVenda: number;
  custoMaterial: number | null;
  custoLaboratorio: number | null;
  custoHoraProfissional: number | null;
  duracaoMinutos: number | null;
}

export interface AtendimentoMargem {
  procedimentoId: string | null;
  /** Valor cobrado; null usa o preço de venda. */
  valor: number | null;
}

export interface ProcedimentoMargem {
  id: string;
  nome: string;
  precoVenda: number;
  custoTotal: number;
  /** Margem bruta % sobre o preço de venda (null se o preço for 0). */
  margemPercent: number | null;
  /** Lucro por atendimento no preço de venda, já sem a taxa da maquininha. */
  lucroPorAtendimento: number;
  atendimentos: number;
  receita: number;
  /** Lucro somado dos atendimentos do período, pelo valor realmente cobrado. */
  lucroPeriodo: number;
  quadrante: Quadrante;
}

export interface ResultadoMargens {
  /** Só os que têm custo calculável, da maior margem pra menor. */
  procedimentos: ProcedimentoMargem[];
  /** Procedimentos sem custo configurado (fora do ranking). */
  semCusto: number;
  maiores: ProcedimentoMargem[];
  menores: ProcedimentoMargem[];
  medianaAtendimentos: number;
}

export function mediana(valores: number[]): number {
  if (valores.length === 0) return 0;
  const ordenados = [...valores].sort((a, b) => a - b);
  const meio = Math.floor(ordenados.length / 2);
  return ordenados.length % 2 === 1 ? ordenados[meio] : (ordenados[meio - 1] + ordenados[meio]) / 2;
}

export function analisarMargens(
  procedimentos: ProcedimentoBase[],
  clinica: { custoFixoMensal: number | null; horasUteisMes: number | null },
  taxaPercentual: number,
  atendimentos: AtendimentoMargem[],
  tamanhoLista = 5
): ResultadoMargens {
  const porProcedimento = new Map<string, AtendimentoMargem[]>();
  for (const atendimento of atendimentos) {
    if (!atendimento.procedimentoId) continue;
    const lista = porProcedimento.get(atendimento.procedimentoId) ?? [];
    lista.push(atendimento);
    porProcedimento.set(atendimento.procedimentoId, lista);
  }

  let semCusto = 0;
  const calculados: Omit<ProcedimentoMargem, "quadrante">[] = [];

  for (const p of procedimentos) {
    const custo = custoProcedimento(
      {
        custo_material: p.custoMaterial,
        custo_laboratorio: p.custoLaboratorio,
        custo_hora_profissional: p.custoHoraProfissional,
        duracao_minutos: p.duracaoMinutos,
      },
      { custo_fixo_mensal: clinica.custoFixoMensal, horas_uteis_mes: clinica.horasUteisMes }
    );
    if (custo === null) {
      semCusto++;
      continue;
    }

    const doProcedimento = porProcedimento.get(p.id) ?? [];
    let receita = 0;
    let lucroPeriodo = 0;
    for (const { valor } of doProcedimento) {
      const cobrado = valor ?? p.precoVenda;
      receita += cobrado;
      lucroPeriodo += margemLiquida(cobrado, custo.total, taxaPercentual).lucro;
    }

    calculados.push({
      id: p.id,
      nome: p.nome,
      precoVenda: p.precoVenda,
      custoTotal: custo.total,
      margemPercent: p.precoVenda > 0 ? ((p.precoVenda - custo.total) / p.precoVenda) * 100 : null,
      lucroPorAtendimento: margemLiquida(p.precoVenda, custo.total, taxaPercentual).lucro,
      atendimentos: doProcedimento.length,
      receita,
      lucroPeriodo,
    });
  }

  const medianaAtendimentos = mediana(calculados.map((p) => p.atendimentos));

  const comQuadrante: ProcedimentoMargem[] = calculados.map((p) => {
    const margemAlta = p.margemPercent !== null && p.margemPercent > MARGEM_SAUDAVEL_PERCENT;
    const volumeAlto = p.atendimentos > 0 && p.atendimentos >= medianaAtendimentos;
    const quadrante: Quadrante = margemAlta
      ? volumeAlto
        ? "carroChefe"
        : "promover"
      : volumeAlto
        ? "revisarPreco"
        : "avaliar";
    return { ...p, quadrante };
  });

  const ordenados = comQuadrante.sort(
    (a, b) => (b.margemPercent ?? -Infinity) - (a.margemPercent ?? -Infinity) || b.lucroPeriodo - a.lucroPeriodo
  );
  // Catálogo pequeno: metade de cima em "maiores", o resto em "menores" —
  // senão "maiores" engoliria tudo, inclusive margem negativa.
  const maiores = ordenados.slice(0, Math.min(tamanhoLista, Math.ceil(ordenados.length / 2)));
  const idsMaiores = new Set(maiores.map((p) => p.id));
  const menores = [...ordenados]
    .reverse()
    .filter((p) => !idsMaiores.has(p.id))
    .slice(0, tamanhoLista);

  return { procedimentos: ordenados, semCusto, maiores, menores, medianaAtendimentos };
}
