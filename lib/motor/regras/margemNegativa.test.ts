import { describe, it, expect } from "vitest";
import { margemNegativa } from "./margemNegativa";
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

const procedimentoLucrativo: ProcedimentoCustoContext = {
  id: "proc-lucrativo",
  nome: "Limpeza",
  valorCobrado: 300,
  material: 20,
  laboratorio: 0,
  profissional: 80,
  overhead: 50,
  total: 150,
  taxa: 7.5,
};

const procedimentoNegativo: ProcedimentoCustoContext = {
  id: "proc-negativo",
  nome: "Canal",
  valorCobrado: 400,
  material: 180,
  laboratorio: 100,
  profissional: 120,
  overhead: 90,
  total: 490,
  taxa: 10,
};

describe("margemNegativa", () => {
  it("procedimentos vazio -> null (dado insuficiente, não 'sem problema')", () => {
    expect(margemNegativa(contextoCom([]))).toBeNull();
  });

  it("procedimentos existe mas nenhum negativo -> []", () => {
    expect(margemNegativa(contextoCom([procedimentoLucrativo]))).toEqual([]);
  });

  it("procedimento com total > valorCobrado -> Alerta correto", () => {
    const alertas = margemNegativa(
      contextoCom([procedimentoLucrativo, procedimentoNegativo])
    );

    expect(alertas).not.toBeNull();
    expect(alertas).toHaveLength(1);

    const [alerta] = alertas!;
    expect(alerta.id).toBe("margem-negativa-proc-negativo");
    expect(alerta.titulo).toBe("Margem negativa: Canal");
    expect(alerta.severidade).toBe("vermelho");
    expect(alerta.impactoReais).toBe(90); // 490 - 400
    expect(alerta.dados).toEqual({
      valorCobrado: 400,
      custoTotal: 490,
      prejuizo: 90,
    });
  });
});
