import { describe, expect, it } from "vitest";
import { calcularRfm, notasPorPosicao, segmentoDe, type AtendimentoRfm } from "./rfm";
import { analisarMargens, mediana, type ProcedimentoBase } from "./margens";
import { resumoPorCanal } from "./canais";
import { linkWhatsApp } from "./contato";

describe("linkWhatsApp", () => {
  it("só celular com DDD vira link (com ou sem +55)", () => {
    expect(linkWhatsApp("(11) 98765-4321")).toBe("https://wa.me/5511987654321");
    expect(linkWhatsApp("+55 11 98765-4321")).toBe("https://wa.me/5511987654321");
    expect(linkWhatsApp("(11) 3456-7890")).toBeNull();
    expect(linkWhatsApp("123")).toBeNull();
    expect(linkWhatsApp(null)).toBeNull();
  });
});

const AGORA = new Date("2026-10-05T12:00:00Z");
const DIA = 24 * 60 * 60 * 1000;

function visitas(pacienteId: string, diasAtras: number[], valor: number | null): AtendimentoRfm[] {
  return diasAtras.map((dias) => ({
    pacienteId,
    dataHora: new Date(AGORA.getTime() - dias * DIA).toISOString(),
    valor,
  }));
}

describe("notasPorPosicao", () => {
  it("espalha de 1 a 5 pela posição", () => {
    expect(notasPorPosicao([10, 20, 30, 40, 50], true)).toEqual([1, 2, 3, 4, 5]);
    // recência: menos dias é melhor
    expect(notasPorPosicao([5, 100, 400], false)).toEqual([5, 3, 1]);
  });

  it("empate recebe a mesma nota; um paciente só fica no meio", () => {
    expect(notasPorPosicao([1, 1, 1, 1], true)).toEqual([3, 3, 3, 3]);
    expect(notasPorPosicao([7], true)).toEqual([3]);
  });
});

describe("segmentoDe", () => {
  it("classifica pelas notas", () => {
    expect(segmentoDe(5, 5, 5)).toBe("campeoes");
    expect(segmentoDe(3, 4, 2)).toBe("fieis");
    expect(segmentoDe(5, 3, 2)).toBe("potenciais");
    expect(segmentoDe(5, 1, 1)).toBe("novos");
    expect(segmentoDe(3, 2, 2)).toBe("atencao");
    expect(segmentoDe(1, 4, 4)).toBe("emRisco");
    expect(segmentoDe(2, 1, 5)).toBe("emRisco");
    expect(segmentoDe(1, 1, 1)).toBe("hibernando");
  });
});

describe("calcularRfm", () => {
  const atendimentos = [
    ...visitas("A", [10, 40, 70, 100, 130, 160], 300),
    ...visitas("B", [5], 200),
    ...visitas("C", [200, 230, 260, 290, 320], 300),
    ...visitas("D", [300], 100),
    ...visitas("E", [60, 120, 180], 200),
  ];
  const resultado = calcularRfm(atendimentos, AGORA, 2);
  const por = (id: string) => resultado.pacientes.find((p) => p.pacienteId === id)!;

  it("calcula recência, frequência e valor de cada paciente", () => {
    expect(por("A")).toMatchObject({ diasDesdeUltima: 10, visitas: 6, valor: 1800, r: 4, f: 5, m: 5 });
    expect(por("C")).toMatchObject({ diasDesdeUltima: 200, visitas: 5, valor: 1500, r: 2, f: 4, m: 4 });
  });

  it("segmenta cada um", () => {
    expect(por("A").segmento).toBe("campeoes");
    expect(por("B").segmento).toBe("novos");
    expect(por("C").segmento).toBe("emRisco");
    expect(por("D").segmento).toBe("hibernando");
    expect(por("E").segmento).toBe("atencao");
  });

  it("melhores pela nota (desempate por valor) e menores sem repetir os melhores", () => {
    expect(resultado.melhores.map((p) => p.pacienteId)).toEqual(["A", "C"]);
    // D tem a menor nota; B e E empatam em 9 e quem está há mais tempo sem vir vem antes.
    expect(resultado.menores.map((p) => p.pacienteId)).toEqual(["D", "E"]);
  });

  it("indicadores gerais", () => {
    expect(resultado.ativos).toBe(3);
    expect(resultado.taxaRetorno).toBeCloseTo(60);
    expect(resultado.ticketMedio).toBeCloseTo(4200 / 16);
    const emRisco = resultado.segmentos.find((s) => s.segmento === "emRisco")!;
    expect(emRisco).toEqual({ segmento: "emRisco", pacientes: 1, valor: 1500 });
  });

  it("atendimento sem valor conta como visita mas não entra no ticket", () => {
    const r = calcularRfm([...visitas("X", [1], null), ...visitas("X", [20], 100)], AGORA);
    expect(r.pacientes[0]).toMatchObject({ visitas: 2, valor: 100 });
    expect(r.ticketMedio).toBe(100);
  });

  it("sem atendimentos não quebra", () => {
    const vazio = calcularRfm([], AGORA);
    expect(vazio.pacientes).toEqual([]);
    expect(vazio.taxaRetorno).toBeNull();
    expect(vazio.ticketMedio).toBeNull();
  });
});

describe("analisarMargens", () => {
  const clinica = { custoFixoMensal: 17600, horasUteisMes: 176 }; // R$ 100/h de custo fixo
  const base = { custoLaboratorio: 0, custoHoraProfissional: 100 };
  const procedimentos: ProcedimentoBase[] = [
    { id: "clareamento", nome: "Clareamento", precoVenda: 1000, custoMaterial: 200, duracaoMinutos: 60, ...base },
    { id: "consulta", nome: "Consulta", precoVenda: 300, custoMaterial: 10, duracaoMinutos: 60, ...base },
    { id: "limpeza", nome: "Limpeza", precoVenda: 250, custoMaterial: 20, duracaoMinutos: 30, ...base },
    { id: "sem-custo", nome: "Sem duração", precoVenda: 100, custoMaterial: 0, duracaoMinutos: 0, ...base },
  ];
  const atendimentos = [
    ...Array.from({ length: 10 }, () => ({ procedimentoId: "consulta", valor: 300 })),
    { procedimentoId: "clareamento", valor: 900 },
    { procedimentoId: null, valor: 50 },
  ];
  const resultado = analisarMargens(procedimentos, clinica, 0, atendimentos, 2);
  const por = (id: string) => resultado.procedimentos.find((p) => p.id === id)!;

  it("ordena pela margem e separa quem não tem custo calculável", () => {
    expect(resultado.procedimentos.map((p) => p.id)).toEqual(["clareamento", "limpeza", "consulta"]);
    expect(resultado.semCusto).toBe(1);
    expect(por("clareamento").margemPercent).toBeCloseTo(60);
    expect(por("consulta").margemPercent).toBeCloseTo(30);
  });

  it("usa o valor realmente cobrado no período", () => {
    expect(por("clareamento")).toMatchObject({ atendimentos: 1, receita: 900, lucroPeriodo: 500 });
    expect(por("consulta")).toMatchObject({ atendimentos: 10, receita: 3000 });
    expect(por("consulta").lucroPeriodo).toBeCloseTo(900);
  });

  it("classifica em quadrantes de margem x volume", () => {
    expect(resultado.medianaAtendimentos).toBe(1);
    expect(por("clareamento").quadrante).toBe("carroChefe");
    expect(por("limpeza").quadrante).toBe("promover");
    // 30% cravado não é margem saudável
    expect(por("consulta").quadrante).toBe("revisarPreco");
  });

  it("maiores e menores sem repetir", () => {
    expect(resultado.maiores.map((p) => p.id)).toEqual(["clareamento", "limpeza"]);
    expect(resultado.menores.map((p) => p.id)).toEqual(["consulta"]);
  });

  it("catálogo pequeno divide ao meio em vez de pôr tudo em maiores", () => {
    const todos = analisarMargens(procedimentos, clinica, 0, [], 5);
    expect(todos.maiores.map((p) => p.id)).toEqual(["clareamento", "limpeza"]);
    // menores começa pela pior margem
    expect(todos.menores.map((p) => p.id)).toEqual(["consulta"]);
  });

  it("lucro por atendimento desconta a taxa da maquininha", () => {
    const comTaxa = analisarMargens(procedimentos, clinica, 5, [], 5);
    expect(comTaxa.procedimentos.find((p) => p.id === "clareamento")!.lucroPorAtendimento).toBeCloseTo(550);
  });

  it("mediana", () => {
    expect(mediana([])).toBe(0);
    expect(mediana([3, 1, 2])).toBe(2);
    expect(mediana([4, 1, 3, 2])).toBe(2.5);
  });
});

describe("resumoPorCanal", () => {
  it("conversão por canal, do que mais converte pro que menos", () => {
    const canais = resumoPorCanal([
      { origem: "indicacao", status: "convertido", valorEstimado: 500 },
      { origem: "indicacao", status: "convertido", valorEstimado: 300 },
      { origem: "indicacao", status: "contato_feito", valorEstimado: 900 },
      { origem: "instagram", status: "convertido", valorEstimado: null },
      { origem: "instagram", status: "proposta_enviada", valorEstimado: null },
      { origem: "instagram", status: "contato_feito", valorEstimado: null },
      { origem: "instagram", status: "contato_feito", valorEstimado: null },
      { origem: "outro", status: "interesse_confirmado", valorEstimado: null },
    ]);
    expect(canais.map((c) => c.origem)).toEqual(["indicacao", "instagram", "outro"]);
    expect(canais[0]).toMatchObject({ leads: 3, convertidos: 2, valorConvertido: 800 });
    expect(canais[0].taxaConversao).toBeCloseTo(66.67, 1);
    expect(canais[1].taxaConversao).toBe(25);
    expect(canais[2].taxaConversao).toBe(0);
  });
});
