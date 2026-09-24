import { describe, it, expect } from "vitest";
import { desvioComponenteCusto } from "./desvioComponenteCusto";
import type { Componente } from "./desvioComponenteCusto";
import type { MotorContext, ProcedimentoCustoContext } from "../types";

const AI_VAZIO: MotorContext["ai"] = {
  radar: {
    categoriasUltimos30Dias: [],
    categoriasAnteriores30Dias: [],
    receitaUltimos30Dias: 0,
    receitaAnteriores30Dias: 0,
    despesaUltimos30Dias: 0,
    despesaAnteriores30Dias: 0,
  },
  resumo: {
    mesReferencia: "Setembro de 2026",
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
    mediaDespesaDiaria30d: 0,
    receitaConfirmadaProximos30Dias: 0,
    quantidadeAgendamentosConfirmadosProximos30Dias: 0,
    saldoProjetado30Dias: 0,
  },
};

const MIX_VAZIO: MotorContext["mixRecebimento"] = {
  estimado: {},
  real: {},
};

function contextoCom(procedimentos: ProcedimentoCustoContext[]): MotorContext {
  return { ai: AI_VAZIO, procedimentos, mixRecebimento: MIX_VAZIO, precosConvenio: [] };
}

/** Procedimento com todos os componentes zerados por default — só o que
 *  for passado em `overrides` fica não-zero, pra isolar o componente sob
 *  teste em cada caso. */
function proc(
  id: string,
  nome: string,
  overrides: Partial<Record<Componente, number>> = {}
): ProcedimentoCustoContext {
  return {
    id,
    nome,
    valorCobrado: 500,
    material: 0,
    laboratorio: 0,
    profissional: 0,
    overhead: 0,
    total: 0,
    taxa: 0,
    ...overrides,
  };
}

describe("desvioComponenteCusto", () => {
  it("menos de 2 procedimentos -> null", () => {
    expect(desvioComponenteCusto(contextoCom([]))).toBeNull();
    expect(desvioComponenteCusto(contextoCom([proc("a", "A")]))).toBeNull();
  });

  it("componente igual entre todos os procedimentos -> [] (sem desvio)", () => {
    const a = proc("a", "A", {
      material: 100,
      laboratorio: 50,
      profissional: 80,
      overhead: 40,
      taxa: 10,
    });
    const b = proc("b", "B", {
      material: 100,
      laboratorio: 50,
      profissional: 80,
      overhead: 40,
      taxa: 10,
    });

    expect(desvioComponenteCusto(contextoCom([a, b]))).toEqual([]);
  });

  it("componente zerado no próprio procedimento -> não gera alerta pra esse componente", () => {
    const a = proc("a", "A", { laboratorio: 0 });
    const b = proc("b", "B", { laboratorio: 100 });
    const c = proc("c", "C", { laboratorio: 100 });

    // b e c têm o mesmo valor entre si (nenhum desvio), e a é pulado por
    // ter o componente zerado — nenhum alerta deveria sair daqui.
    expect(desvioComponenteCusto(contextoCom([a, b, c]))).toEqual([]);
  });

  it("componente zerado em todos os pares -> não gera alerta mesmo com valor próprio", () => {
    const a = proc("a", "A", { overhead: 50 });
    const b = proc("b", "B", { overhead: 0 });
    const c = proc("c", "C", { overhead: 0 });

    expect(desvioComponenteCusto(contextoCom([a, b, c]))).toEqual([]);
  });

  it("componente 20% acima da média dos pares -> alerta amarelo", () => {
    const a = proc("a", "A", { profissional: 120 });
    const b = proc("b", "B", { profissional: 100 });
    const c = proc("c", "C", { profissional: 100 });

    const alertas = desvioComponenteCusto(contextoCom([a, b, c]));

    expect(alertas).not.toBeNull();
    expect(alertas).toHaveLength(1);

    const [alerta] = alertas!;
    expect(alerta.id).toBe("desvio-a-profissional");
    expect(alerta.titulo).toBe("A: profissional acima da média");
    expect(alerta.severidade).toBe("amarelo");
    expect(alerta.impactoReais).toBe(20);
    expect(alerta.dados).toEqual({
      componente: "profissional",
      valorProcedimento: 120,
      mediaClinica: 100,
      desvioPercent: 20,
      tamanhoAmostraPares: 2,
    });
  });

  it("componente 60% acima da média dos pares -> alerta vermelho", () => {
    const a = proc("a", "A", { material: 160 });
    const b = proc("b", "B", { material: 100 });
    const c = proc("c", "C", { material: 100 });

    const alertas = desvioComponenteCusto(contextoCom([a, b, c]));

    expect(alertas).not.toBeNull();
    expect(alertas).toHaveLength(1);

    const [alerta] = alertas!;
    expect(alerta.id).toBe("desvio-a-material");
    expect(alerta.severidade).toBe("vermelho");
    expect(alerta.impactoReais).toBe(60);
    expect(alerta.dados).toEqual({
      componente: "material",
      valorProcedimento: 160,
      mediaClinica: 100,
      desvioPercent: 60,
      tamanhoAmostraPares: 2,
    });
  });
});
