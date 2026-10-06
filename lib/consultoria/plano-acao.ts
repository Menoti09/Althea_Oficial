import { MARGEM_SAUDAVEL_PERCENT } from "../procedimentos/margem";
import type {
  Alerta,
  AlertaMensagem,
  ComponenteCusto,
  MotorContext,
  ProcedimentoCustoContext,
  Severidade,
} from "../motor/types";

/**
 * Consultoria: transforma o diagnóstico (alertas do Motor de Regras + a
 * previsão de caixa) em planos de ação com números da própria clínica.
 * Determinístico como o Motor — cada passo sai de uma conta, nunca de IA.
 * Os passos são estruturados; a UI monta o texto no idioma do usuário.
 */

/** Janela usada pra medir quantas vezes cada procedimento foi feito. */
export const DIAS_PERIODO_CONSULTORIA = 90;

export type DestinoPlano = "procedimentos" | "convenios" | "custos" | "financeiro";

export type PassoAcao =
  | { chave: "precoMinimo"; precoAtual: number; precoMinimo: number }
  | { chave: "precoSaudavel"; precoAtual: number; precoSugerido: number; margemAlvo: number }
  | { chave: "cortarCusto"; corte: number; maiorComponente: ComponenteCusto; valorMaiorComponente: number }
  | { chave: "dicaComponente"; componente: ComponenteCusto }
  | { chave: "voltarMedia"; componente: ComponenteCusto; valorAtual: number; media: number }
  | { chave: "portaEntrada" }
  | { chave: "renegociarConvenio"; convenio: string; valorAtual: number; valorMinimo: number; valorSaudavel: number }
  | { chave: "limitarConvenio"; convenio: string }
  | { chave: "caixaProjecao"; saldoProjetado: number; receitaConfirmada: number; despesaPrevista: number }
  | { chave: "caixaAgenda"; confirmados: number }
  | { chave: "caixaDebitos" }
  | { chave: "caixaDespesas"; despesaMediaDiaria: number };

export type Diagnostico =
  | { tipo: "alerta"; mensagem: AlertaMensagem }
  | { tipo: "caixaNegativo"; saldoProjetado: number };

export interface PlanoAcao {
  id: string;
  diagnostico: Diagnostico;
  severidade: Severidade;
  /** Quanto o problema tira (ou deixa de render) por atendimento. null =
   *  não se mede por atendimento (ex.: caixa). */
  impactoPorAtendimento: number | null;
  /** Atendimentos realizados no período de referência. null = não se aplica. */
  atendimentos: number | null;
  /** impactoPorAtendimento × atendimentos (ou o saldo, no caso do caixa). */
  impactoPeriodo: number | null;
  passos: PassoAcao[];
  destino: DestinoPlano;
}

export interface EntradaConsultoria {
  alertas: Alerta[];
  contexto: MotorContext;
  /** procedimentoId -> atendimentos realizados nos últimos DIAS_PERIODO_CONSULTORIA dias. */
  atendimentosPorProcedimento: Record<string, number>;
}

/** Menor preço (em múltiplos de R$ 5) com margem bruta ACIMA do alvo — no
 *  alvo exato o procedimento ainda fica amarelo no Radar. */
export function precoParaMargem(custoTotal: number, margemAlvoPercent: number): number {
  const exato = custoTotal / (1 - margemAlvoPercent / 100);
  return Math.floor(exato / 5) * 5 + 5;
}

const COMPONENTES_DO_TOTAL: readonly ComponenteCusto[] = ["material", "laboratorio", "profissional", "overhead"];

/** Componente que mais pesa no custo total (taxa não entra no total). */
export function maiorComponente(procedimento: ProcedimentoCustoContext): { componente: ComponenteCusto; valor: number } {
  let maior: { componente: ComponenteCusto; valor: number } = { componente: "material", valor: procedimento.material };
  for (const componente of COMPONENTES_DO_TOTAL) {
    if (procedimento[componente] > maior.valor) maior = { componente, valor: procedimento[componente] };
  }
  return maior;
}

function numero(valor: number | string | undefined): number {
  const n = Number(valor);
  return Number.isFinite(n) ? n : 0;
}

/** Quanto o custo teria que cair, no preço atual, pra margem ficar saudável. */
function corteParaSaudavel(valorCobrado: number, custoTotal: number): number {
  return Math.max(0, custoTotal - valorCobrado * (1 - MARGEM_SAUDAVEL_PERCENT / 100));
}

function passoCortarCusto(
  procedimento: ProcedimentoCustoContext | undefined,
  valorCobrado: number,
  custoTotal: number
): PassoAcao[] {
  if (!procedimento) return [];
  const maior = maiorComponente(procedimento);
  return [
    {
      chave: "cortarCusto",
      corte: corteParaSaudavel(valorCobrado, custoTotal),
      maiorComponente: maior.componente,
      valorMaiorComponente: maior.valor,
    },
  ];
}

function passoDicaMaiorComponente(procedimento: ProcedimentoCustoContext | undefined): PassoAcao[] {
  return procedimento ? [{ chave: "dicaComponente", componente: maiorComponente(procedimento).componente }] : [];
}

function comVolume(
  impactoPorAtendimento: number,
  atendimentos: number | null
): Pick<PlanoAcao, "impactoPorAtendimento" | "atendimentos" | "impactoPeriodo"> {
  return {
    impactoPorAtendimento,
    atendimentos,
    impactoPeriodo: atendimentos === null ? null : impactoPorAtendimento * atendimentos,
  };
}

function planoDoAlerta(
  alerta: Alerta,
  procedimento: ProcedimentoCustoContext | undefined,
  atendimentos: number | null
): PlanoAcao | null {
  const diagnostico: Diagnostico = { tipo: "alerta", mensagem: alerta.mensagem };
  const base = { id: alerta.id, diagnostico, severidade: alerta.severidade };
  const { mensagem, dados } = alerta;

  switch (mensagem.chave) {
    case "margemNegativa": {
      const valorCobrado = numero(dados.valorCobrado);
      const custoTotal = numero(dados.custoTotal);
      return {
        ...base,
        ...comVolume(alerta.impactoReais, atendimentos),
        destino: "procedimentos",
        passos: [
          { chave: "precoMinimo", precoAtual: valorCobrado, precoMinimo: Math.ceil(custoTotal) },
          {
            chave: "precoSaudavel",
            precoAtual: valorCobrado,
            precoSugerido: precoParaMargem(custoTotal, MARGEM_SAUDAVEL_PERCENT),
            margemAlvo: MARGEM_SAUDAVEL_PERCENT,
          },
          ...passoCortarCusto(procedimento, valorCobrado, custoTotal),
          { chave: "portaEntrada" },
        ],
      };
    }
    case "margemBaixa":
    case "margemCritica": {
      const valorCobrado = numero(dados.valorCobrado);
      const custoTotal = numero(dados.custoTotal);
      return {
        ...base,
        ...comVolume(alerta.impactoReais, atendimentos),
        destino: "procedimentos",
        passos: [
          {
            chave: "precoSaudavel",
            precoAtual: valorCobrado,
            precoSugerido: precoParaMargem(custoTotal, MARGEM_SAUDAVEL_PERCENT),
            margemAlvo: MARGEM_SAUDAVEL_PERCENT,
          },
          ...passoCortarCusto(procedimento, valorCobrado, custoTotal),
          ...passoDicaMaiorComponente(procedimento),
        ],
      };
    }
    case "margemNegativaConvenio": {
      const custoTotal = numero(dados.custoTotal);
      return {
        ...base,
        // Volume por convênio exigiria cruzar com o convênio de cada paciente —
        // fica só o impacto por atendimento.
        ...comVolume(alerta.impactoReais, null),
        destino: "convenios",
        passos: [
          {
            chave: "renegociarConvenio",
            convenio: mensagem.convenio,
            valorAtual: numero(dados.valorConvenio),
            valorMinimo: Math.ceil(custoTotal),
            valorSaudavel: precoParaMargem(custoTotal, MARGEM_SAUDAVEL_PERCENT),
          },
          { chave: "limitarConvenio", convenio: mensagem.convenio },
          ...passoDicaMaiorComponente(procedimento),
        ],
      };
    }
    case "desvioComponente":
      return {
        ...base,
        ...comVolume(alerta.impactoReais, atendimentos),
        destino: mensagem.componente === "taxa" ? "custos" : "procedimentos",
        passos: [
          {
            chave: "voltarMedia",
            componente: mensagem.componente,
            valorAtual: numero(dados.valorProcedimento),
            media: numero(dados.mediaClinica),
          },
          { chave: "dicaComponente", componente: mensagem.componente },
        ],
      };
  }
}

/** Caixa projetado negativo é diagnóstico mesmo sem alerta no Radar — é a
 *  "surpresa de caixa" que o produto existe pra evitar. */
function planoDeCaixa(contexto: MotorContext): PlanoAcao | null {
  const previsao = contexto.ai.previsao;
  if (previsao.saldoProjetado30Dias >= 0) return null;

  return {
    id: "caixa-negativo",
    diagnostico: { tipo: "caixaNegativo", saldoProjetado: previsao.saldoProjetado30Dias },
    severidade: "vermelho",
    impactoPorAtendimento: null,
    atendimentos: null,
    impactoPeriodo: previsao.saldoProjetado30Dias,
    destino: "financeiro",
    passos: [
      {
        chave: "caixaProjecao",
        saldoProjetado: previsao.saldoProjetado30Dias,
        receitaConfirmada: previsao.receitaConfirmadaProximos30Dias,
        despesaPrevista: previsao.mediaDespesaDiaria30d * 30,
      },
      { chave: "caixaAgenda", confirmados: previsao.quantidadeAgendamentosConfirmadosProximos30Dias },
      { chave: "caixaDebitos" },
      { chave: "caixaDespesas", despesaMediaDiaria: previsao.mediaDespesaDiaria30d },
    ],
  };
}

const ORDEM_SEVERIDADE: Record<Severidade, number> = { vermelho: 0, amarelo: 1, verde: 2 };

function peso(plano: PlanoAcao): number {
  return Math.abs(plano.impactoPeriodo ?? plano.impactoPorAtendimento ?? 0);
}

/** Planos de ação do mais urgente pro menos: severidade, depois o tamanho do
 *  impacto (no período, quando há volume). */
export function montarPlanos({ alertas, contexto, atendimentosPorProcedimento }: EntradaConsultoria): PlanoAcao[] {
  const procedimentos = new Map(contexto.procedimentos.map((p) => [p.id, p]));

  const planos = alertas.flatMap((alerta) => {
    const procedimento = alerta.procedimentoId ? procedimentos.get(alerta.procedimentoId) : undefined;
    const atendimentos = alerta.procedimentoId ? atendimentosPorProcedimento[alerta.procedimentoId] ?? 0 : null;
    const plano = planoDoAlerta(alerta, procedimento, atendimentos);
    return plano ? [plano] : [];
  });

  const caixa = planoDeCaixa(contexto);
  if (caixa) planos.push(caixa);

  return planos.sort(
    (a, b) => ORDEM_SEVERIDADE[a.severidade] - ORDEM_SEVERIDADE[b.severidade] || peso(b) - peso(a)
  );
}

/** Conta atendimentos realizados por procedimento (linhas sem procedimento ficam de fora). */
export function contarAtendimentos(linhas: { procedimento_id: string | null }[]): Record<string, number> {
  const contagem: Record<string, number> = {};
  for (const { procedimento_id } of linhas) {
    if (procedimento_id) contagem[procedimento_id] = (contagem[procedimento_id] ?? 0) + 1;
  }
  return contagem;
}
