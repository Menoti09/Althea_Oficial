import { describe, it, expect } from "vitest";
import { margemNegativaConvenio } from "./margemNegativaConvenio";
import type { MotorContext, PrecoConvenioContext } from "../types";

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

function contextoCom(precosConvenio: PrecoConvenioContext[]): MotorContext {
  return {
    ai: AI_VAZIO,
    procedimentos: [],
    mixRecebimento: { estimado: {}, real: {} },
    precosConvenio,
  };
}

const precoLucrativo: PrecoConvenioContext = {
  convenioId: "conv-1",
  convenioNome: "Unimed",
  procedimentoId: "proc-1",
  procedimentoNome: "Limpeza",
  valorConvenio: 180,
  custoTotal: 150,
};

const precoNegativo: PrecoConvenioContext = {
  convenioId: "conv-2",
  convenioNome: "Amil",
  procedimentoId: "proc-2",
  procedimentoNome: "Canal",
  valorConvenio: 350,
  custoTotal: 490,
};

describe("margemNegativaConvenio", () => {
  it("sem preço de convênio cadastrado -> null", () => {
    expect(margemNegativaConvenio(contextoCom([]))).toBeNull();
  });

  it("todos os convênios acima do custo -> []", () => {
    expect(margemNegativaConvenio(contextoCom([precoLucrativo]))).toEqual([]);
  });

  it("convênio pagando abaixo do custo -> Alerta correto", () => {
    const alertas = margemNegativaConvenio(contextoCom([precoLucrativo, precoNegativo]));

    expect(alertas).toHaveLength(1);
    const [alerta] = alertas!;
    expect(alerta.id).toBe("margem-negativa-convenio-conv-2-proc-2");
    expect(alerta.titulo).toBe("Amil paga abaixo do custo: Canal");
    expect(alerta.severidade).toBe("vermelho");
    expect(alerta.impactoReais).toBe(140);
    expect(alerta.dados).toEqual({ valorConvenio: 350, custoTotal: 490, prejuizo: 140 });
  });
});
