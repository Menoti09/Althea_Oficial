import { describe, it, expect } from "vitest";
import {
  calculateVariation,
  monthBoundary,
  toISODate,
  custoFixoPorHora,
  overheadProcedimento,
  custoProcedimento,
  taxaEfetivaMedia,
  custoMaquininha,
  margemLiquida,
  estimarSimplesAnexoIII,
  type ConfigTaxas,
} from "./calculos";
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

describe("taxaEfetivaMedia", () => {
  const mixPadrao: ConfigTaxas = {
    taxa_debito: 1.99,
    taxa_credito_vista: 3.49,
    taxa_credito_parcelado: 4.99,
    usa_antecipacao: false,
    taxa_antecipacao: 2.0,
    mix_dinheiro_pix: 30,
    mix_debito: 25,
    mix_credito_vista: 25,
    mix_credito_parcelado: 20,
  };

  it("soma ponderada pelo mix (defaults da migration)", () => {
    // 0.25*1.99 + 0.25*3.49 + 0.20*4.99 = 0.4975 + 0.8725 + 0.998 = 2.368
    expect(taxaEfetivaMedia(mixPadrao)).toBeCloseTo(2.368, 5);
  });

  it("100% dinheiro/PIX -> taxa efetiva zero", () => {
    const config: ConfigTaxas = {
      ...mixPadrao,
      mix_dinheiro_pix: 100,
      mix_debito: 0,
      mix_credito_vista: 0,
      mix_credito_parcelado: 0,
    };
    expect(taxaEfetivaMedia(config)).toBe(0);
  });

  it("com antecipacao, soma taxa_antecipacao só sobre a fatia em cartao", () => {
    // fatia em cartao = 25+25+20 = 70% -> antecipacao = 0.70*2.00 = 1.40
    // total = 2.368 (cartao) + 1.40 (antecipacao) = 3.768
    const config: ConfigTaxas = { ...mixPadrao, usa_antecipacao: true };
    expect(taxaEfetivaMedia(config)).toBeCloseTo(3.768, 5);
  });

  it("antecipacao nao incide sobre dinheiro/PIX", () => {
    // 100% dinheiro + antecipacao ligada -> continua zero, fatia em cartao e 0%
    const config: ConfigTaxas = {
      ...mixPadrao,
      usa_antecipacao: true,
      mix_dinheiro_pix: 100,
      mix_debito: 0,
      mix_credito_vista: 0,
      mix_credito_parcelado: 0,
    };
    expect(taxaEfetivaMedia(config)).toBe(0);
  });
});

describe("custoMaquininha", () => {
  it("valor * taxa / 100", () => {
    // exemplo do contexto: R$950 parcelado a 4.99% ~= R$47,40 de taxa
    expect(custoMaquininha(950, 4.99)).toBeCloseTo(47.405, 3);
  });

  it("taxa zero -> custo zero", () => {
    expect(custoMaquininha(1000, 0)).toBe(0);
  });
});

describe("margemLiquida", () => {
  it("desconta a taxa da receita, nao do custo do procedimento", () => {
    const r = margemLiquida(950, 300, 4.99);
    expect(r.custoTaxa).toBeCloseTo(47.405, 3);
    expect(r.valorLiquido).toBeCloseTo(902.595, 3);
    expect(r.lucro).toBeCloseTo(602.595, 3);
    expect(r.margemPercent).toBeCloseTo(63.4310526, 5);
  });

  it("taxa zero (100% dinheiro) -> valorLiquido = valor", () => {
    const r = margemLiquida(950, 300, 0);
    expect(r.custoTaxa).toBe(0);
    expect(r.valorLiquido).toBe(950);
    expect(r.lucro).toBe(650);
    expect(r.margemPercent).toBeCloseTo(68.4210526, 5);
  });

  it("valor zero -> margemPercent null, sem dividir por zero", () => {
    const r = margemLiquida(0, 50, 5);
    expect(r.custoTaxa).toBe(0);
    expect(r.lucro).toBe(-50);
    expect(r.margemPercent).toBeNull();
  });
});

describe("estimarSimplesAnexoIII", () => {
  it("RBT12 <= 0 -> null (sem base pra estimar)", () => {
    expect(estimarSimplesAnexoIII(0)).toBeNull();
    expect(estimarSimplesAnexoIII(-100)).toBeNull();
  });

  it("RBT12 acima do teto do Simples (4.8M) -> null", () => {
    expect(estimarSimplesAnexoIII(4_800_001)).toBeNull();
  });

  it("faixa 1 (até 180k) -> alíquota efetiva = nominal (parcela a deduzir 0)", () => {
    const r = estimarSimplesAnexoIII(100_000);
    expect(r?.faixa.faixa).toBe(1);
    expect(r?.aliquotaEfetivaPercent).toBeCloseTo(6.0, 5);
  });

  it("faixa 2 (180k-360k) -> alíquota efetiva menor que a nominal", () => {
    const r = estimarSimplesAnexoIII(300_000);
    expect(r?.faixa.faixa).toBe(2);
    // ((300000*0.112) - 9360) / 300000 * 100
    expect(r?.aliquotaEfetivaPercent).toBeCloseTo(8.08, 2);
    expect(r!.aliquotaEfetivaPercent).toBeLessThan(r!.faixa.aliquotaNominal);
  });

  it("exatamente no teto de uma faixa cai nela, não na próxima", () => {
    const r = estimarSimplesAnexoIII(180_000);
    expect(r?.faixa.faixa).toBe(1);
  });

  it("faixa 6 (teto do Simples) calcula normalmente", () => {
    const r = estimarSimplesAnexoIII(4_800_000);
    expect(r?.faixa.faixa).toBe(6);
    expect(r?.aliquotaEfetivaPercent).toBeCloseTo(19.5, 5);
  });
});
