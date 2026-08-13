import { describe, it, expect } from "vitest";
import { calculateVariation, monthBoundary, toISODate, custoFixoPorHora, overheadProcedimento, custoProcedimento } from "./calculos";
describe("calculateVariation", () => {
  it("crescimento normal", () => expect(calculateVariation(150, 100)).toBe(50));
  it("queda normal", () => expect(calculateVariation(80, 100)).toBe(-20));
  it("base zero vira null", () => expect(calculateVariation(500, 0)).toBeNull());
  it("base negativa vira null", () =>
    expect(calculateVariation(16498, -628)).toBeNull());
  it("nao inverte sinal com base negativa", () =>
    expect(calculateVariation(-500, -1000)).toBeNull());
});

describe("toISODate", () => {
  it("23h de 31/07 em SP ainda e 31/07", () => {
    // 01/08 02:00 UTC = 31/07 23:00 em SP
    expect(toISODate(new Date("2026-08-01T02:00:00Z"))).toBe("2026-07-31");
  });
  it("meio-dia UTC mantem o dia", () => {
    expect(toISODate(new Date("2026-08-15T12:00:00Z"))).toBe("2026-08-15");
  });
});

describe("monthBoundary", () => {
  it("inicio do mes e meia-noite local, nao UTC", () => {
    const b = monthBoundary(0, new Date("2026-08-15T12:00:00Z"));
    // meia-noite de 01/08 em SP = 01/08 03:00 UTC
    expect(b.toISOString()).toBe("2026-08-01T03:00:00.000Z");
  });
  it("mes anterior", () => {
    const b = monthBoundary(1, new Date("2026-08-15T12:00:00Z"));
    expect(b.toISOString()).toBe("2026-07-01T03:00:00.000Z");
  });
  it("atravessa a virada de ano", () => {
    const b = monthBoundary(2, new Date("2026-01-15T12:00:00Z"));
    expect(b.toISOString()).toBe("2025-11-01T03:00:00.000Z");
  });
});
describe("custoFixoPorHora", () => {
  it("divide custo fixo pelas horas uteis", () => {
    expect(custoFixoPorHora(24000, 160)).toBe(150);
  });
  it("null se faltar custo fixo", () => {
    expect(custoFixoPorHora(null, 160)).toBeNull();
  });
  it("null se horas for zero", () => {
    expect(custoFixoPorHora(24000, 0)).toBeNull();
  });
});

describe("overheadProcedimento", () => {
  it("rateia pelo tempo de cadeira", () => {
    expect(overheadProcedimento(24000, 160, 90)).toBe(225);
  });
  it("null sem base configurada", () => {
    expect(overheadProcedimento(null, null, 60)).toBeNull();
  });
});

describe("custoProcedimento", () => {
  const clinica = { custo_fixo_mensal: 24000, horas_uteis_mes: 160 };

  it("decompoe o custo total", () => {
    const r = custoProcedimento(
      {
        custo_material: 180,
        custo_laboratorio: 850,
        custo_hora_profissional: 120,
        duracao_minutos: 90,
      },
      clinica
    );
    expect(r).not.toBeNull();
    expect(r!.material).toBe(180);
    expect(r!.laboratorio).toBe(850);
    expect(r!.profissional).toBe(180);
    expect(r!.overhead).toBe(225);
    expect(r!.total).toBe(1435);
  });

  it("null quando a clinica nao configurou custo fixo", () => {
    const r = custoProcedimento(
      { custo_material: 100, custo_laboratorio: 0, custo_hora_profissional: 100, duracao_minutos: 60 },
      { custo_fixo_mensal: null, horas_uteis_mes: null }
    );
    expect(r).toBeNull();
  });

  it("trata custos ausentes como zero", () => {
    const r = custoProcedimento(
      { custo_material: null, custo_laboratorio: null, custo_hora_profissional: null, duracao_minutos: 60 },
      clinica
    );
    expect(r!.total).toBe(150);
  });
});
