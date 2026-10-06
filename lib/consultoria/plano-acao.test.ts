import { describe, expect, it } from "vitest";
import { contarAtendimentos, maiorComponente, montarPlanos, precoParaMargem } from "./plano-acao";
import { executarRegras } from "../motor/executar";
import type { MotorContext, PrecoConvenioContext, ProcedimentoCustoContext } from "../motor/types";

function contexto(
  procedimentos: ProcedimentoCustoContext[],
  opcoes: { precosConvenio?: PrecoConvenioContext[]; saldoProjetado?: number } = {}
): MotorContext {
  return {
    ai: {
      radar: {
        categoriasUltimos30Dias: [],
        categoriasAnteriores30Dias: [],
        receitaUltimos30Dias: 0,
        receitaAnteriores30Dias: 0,
        despesaUltimos30Dias: 0,
        despesaAnteriores30Dias: 0,
      },
      resumo: {
        mesReferencia: "Outubro de 2026",
        receitaMesAtual: 0,
        despesaMesAtual: 0,
        lucroMesAtual: 0,
        receitaMesAnterior: 0,
        despesaMesAnterior: 0,
        consultasRealizadasMesAtual: 0,
      },
      previsao: {
        saldoLiquidoUltimos30Dias: 0,
        mediaReceitaDiaria30d: 0,
        mediaDespesaDiaria30d: 500,
        receitaConfirmadaProximos30Dias: 4000,
        quantidadeAgendamentosConfirmadosProximos30Dias: 8,
        saldoProjetado30Dias: opcoes.saldoProjetado ?? 1000,
      },
    },
    procedimentos,
    mixRecebimento: { estimado: {}, real: {} },
    precosConvenio: opcoes.precosConvenio ?? [],
  };
}

function proc(
  id: string,
  valorCobrado: number,
  custos: Partial<Pick<ProcedimentoCustoContext, "material" | "laboratorio" | "profissional" | "overhead" | "taxa">>
): ProcedimentoCustoContext {
  const material = custos.material ?? 0;
  const laboratorio = custos.laboratorio ?? 0;
  const profissional = custos.profissional ?? 0;
  const overhead = custos.overhead ?? 0;
  return {
    id,
    nome: id,
    valorCobrado,
    material,
    laboratorio,
    profissional,
    overhead,
    total: material + laboratorio + profissional + overhead,
    taxa: custos.taxa ?? 0,
  };
}

function planosDe(ctx: MotorContext, atendimentos: Record<string, number> = {}) {
  return montarPlanos({ alertas: executarRegras(ctx), contexto: ctx, atendimentosPorProcedimento: atendimentos });
}

describe("precoParaMargem", () => {
  it("fica sempre acima do alvo, em múltiplos de R$ 5", () => {
    // 700 / 0,7 = 1000 exatos -> 30% cravado ainda é amarelo -> 1005
    expect(precoParaMargem(700, 30)).toBe(1005);
    expect(precoParaMargem(123.4, 30)).toBe(180);
    const preco = precoParaMargem(490, 30);
    expect(((preco - 490) / preco) * 100).toBeGreaterThan(30);
  });
});

describe("maiorComponente", () => {
  it("acha o custo que mais pesa (taxa não conta)", () => {
    const p = proc("x", 100, { material: 10, laboratorio: 40, profissional: 20, overhead: 5, taxa: 99 });
    expect(maiorComponente(p)).toEqual({ componente: "laboratorio", valor: 40 });
  });
});

describe("montarPlanos", () => {
  it("margem negativa: preço mínimo, preço saudável, corte de custo e impacto no período", () => {
    const negativo = proc("clareamento", 400, { material: 300, profissional: 120, overhead: 70 });
    const [plano] = planosDe(contexto([negativo]), { clareamento: 6 });

    expect(plano.severidade).toBe("vermelho");
    expect(plano.destino).toBe("procedimentos");
    expect(plano.impactoPorAtendimento).toBe(90);
    expect(plano.atendimentos).toBe(6);
    expect(plano.impactoPeriodo).toBe(540);
    expect(plano.passos.map((p) => p.chave)).toEqual(["precoMinimo", "precoSaudavel", "cortarCusto", "portaEntrada"]);
    expect(plano.passos[0]).toEqual({ chave: "precoMinimo", precoAtual: 400, precoMinimo: 490 });
    expect(plano.passos[2]).toEqual({
      chave: "cortarCusto",
      corte: 210, // 490 - 400 × 0,7
      maiorComponente: "material",
      valorMaiorComponente: 300,
    });
  });

  it("margem baixa (amarela) sugere o preço que tira do amarelo e a dica do maior custo", () => {
    const baixa = proc("limpeza", 950, { material: 100, laboratorio: 0, profissional: 470, overhead: 200 });
    const [plano] = planosDe(contexto([baixa]));
    expect(plano.severidade).toBe("amarelo");
    expect(plano.atendimentos).toBe(0);
    expect(plano.passos.map((p) => p.chave)).toEqual(["precoSaudavel", "cortarCusto", "dicaComponente"]);
    expect(plano.passos[0]).toMatchObject({ precoAtual: 950, precoSugerido: 1105 });
    expect(plano.passos[2]).toEqual({ chave: "dicaComponente", componente: "profissional" });
  });

  it("convênio abaixo do custo: renegociar com valor mínimo e saudável, sem volume", () => {
    const consulta = proc("consulta", 300, { profissional: 200, overhead: 40 });
    const ctx = contexto([consulta], {
      precosConvenio: [
        {
          convenioId: "c1",
          convenioNome: "Unimed",
          procedimentoId: "consulta",
          procedimentoNome: "consulta",
          valorConvenio: 180,
          custoTotal: 240,
        },
      ],
    });
    const plano = planosDe(ctx).find((p) => p.destino === "convenios")!;
    expect(plano.atendimentos).toBeNull();
    expect(plano.impactoPeriodo).toBeNull();
    expect(plano.passos[0]).toEqual({
      chave: "renegociarConvenio",
      convenio: "Unimed",
      valorAtual: 180,
      valorMinimo: 240,
      valorSaudavel: 345,
    });
  });

  it("desvio de taxa manda pra custos e taxas; os outros desvios, pra procedimentos", () => {
    const a = proc("a", 1000, { material: 100, overhead: 100, taxa: 80 });
    const b = proc("b", 1000, { material: 100, overhead: 100, taxa: 20 });
    const c = proc("c", 1000, { material: 100, overhead: 100, taxa: 20 });
    const plano = planosDe(contexto([a, b, c])).find((p) => p.id === "desvio-a-taxa")!;
    expect(plano.destino).toBe("custos");
    expect(plano.passos[0]).toEqual({ chave: "voltarMedia", componente: "taxa", valorAtual: 80, media: 20 });
  });

  it("caixa projetado negativo vira plano mesmo sem alerta no Radar", () => {
    expect(planosDe(contexto([], { saldoProjetado: 500 }))).toEqual([]);
    const [plano] = planosDe(contexto([], { saldoProjetado: -2500 }));
    expect(plano.id).toBe("caixa-negativo");
    expect(plano.destino).toBe("financeiro");
    expect(plano.passos[0]).toEqual({
      chave: "caixaProjecao",
      saldoProjetado: -2500,
      receitaConfirmada: 4000,
      despesaPrevista: 15000,
    });
  });

  it("ordena por severidade e, dentro dela, pelo maior impacto no período", () => {
    // Um componente diferente em cada um, pra não disparar desvio de custo.
    const pequeno = proc("pequeno", 100, { material: 120 }); // -20 por atendimento
    const grande = proc("grande", 100, { laboratorio: 150 }); // -50 por atendimento
    const amarelo = proc("amarelo", 1000, { profissional: 800 }); // 20% de margem
    const planos = planosDe(contexto([amarelo, pequeno, grande]), { pequeno: 10, grande: 1, amarelo: 50 });
    expect(planos.map((p) => p.id)).toEqual([
      "margem-negativa-pequeno", // 200 no período
      "margem-negativa-grande", // 50 no período
      "margem-baixa-amarelo",
    ]);
  });
});

describe("contarAtendimentos", () => {
  it("conta por procedimento e ignora atendimento sem procedimento", () => {
    expect(
      contarAtendimentos([
        { procedimento_id: "a" },
        { procedimento_id: "a" },
        { procedimento_id: null },
        { procedimento_id: "b" },
      ])
    ).toEqual({ a: 2, b: 1 });
  });
});
