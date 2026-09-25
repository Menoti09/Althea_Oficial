import { describe, it, expect } from "vitest";
import { margemBaixa } from "./margemBaixa";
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

function contextoCom(procedimentos: ProcedimentoCustoContext[]): MotorContext {
  return {
    ai: AI_VAZIO,
    procedimentos,
    mixRecebimento: { estimado: {}, real: {} },
    precosConvenio: [],
  };
}

function proc(id: string, valorCobrado: number, total: number): ProcedimentoCustoContext {
  return {
    id,
    nome: id,
    valorCobrado,
    material: 0,
    laboratorio: 0,
    profissional: 0,
    overhead: 0,
    total,
    taxa: 0,
  };
}

describe("margemBaixa", () => {
  it("sem procedimentos -> null", () => {
    expect(margemBaixa(contextoCom([]))).toBeNull();
  });

  it("margem saudável (>30%) -> sem alerta", () => {
    expect(margemBaixa(contextoCom([proc("ok", 1000, 600)]))).toEqual([]);
  });

  it("prejuízo fica com margemNegativa -> sem alerta aqui", () => {
    expect(margemBaixa(contextoCom([proc("neg", 400, 490)]))).toEqual([]);
  });

  it("caso real: R$ 950 com custo R$ 770 (18,9%) -> amarelo, faltam R$ 105", () => {
    const [alerta] = margemBaixa(contextoCom([proc("limpeza de pele", 950, 770)]))!;
    expect(alerta.severidade).toBe("amarelo");
    expect(alerta.titulo).toBe("Margem baixa: limpeza de pele (18,9%)");
    expect(alerta.impactoReais).toBeCloseTo(105);
  });

  it("margem abaixo de 10% -> vermelho (crítica)", () => {
    const [alerta] = margemBaixa(contextoCom([proc("crit", 1000, 950)]))!;
    expect(alerta.severidade).toBe("vermelho");
    expect(alerta.titulo).toBe("Margem crítica: crit (5,0%)");
  });
});
