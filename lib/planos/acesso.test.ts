import { describe, expect, it } from "vitest";
import { marketingLiberado } from "./acesso";

describe("marketingLiberado", () => {
  it("só libera com o Profissional pago", () => {
    expect(marketingLiberado({ statusAssinatura: "ativa", planoEfetivo: "profissional" })).toBe(true);
  });

  it("o teste grátis (que vale como Profissional) não libera", () => {
    expect(marketingLiberado({ statusAssinatura: "trial", planoEfetivo: "profissional" })).toBe(false);
  });

  it("Essencial pago, inadimplente ou cancelado não libera", () => {
    expect(marketingLiberado({ statusAssinatura: "ativa", planoEfetivo: "essencial" })).toBe(false);
    expect(marketingLiberado({ statusAssinatura: "inadimplente", planoEfetivo: "essencial" })).toBe(false);
    expect(marketingLiberado({ statusAssinatura: "cancelada", planoEfetivo: "essencial" })).toBe(false);
  });
});
