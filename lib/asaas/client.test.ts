import { describe, expect, it } from "vitest";
import { situacaoDasCobrancas, type AsaasCobranca } from "./client";

function cobranca(dueDate: string, status: string): AsaasCobranca {
  return { id: `pay_${dueDate}`, status, dueDate, invoiceUrl: "", subscription: "sub_1" };
}

describe("situacaoDasCobrancas", () => {
  it("só fatura pendente: nada decidido ainda", () => {
    expect(situacaoDasCobrancas([cobranca("2026-10-26", "PENDING")])).toBeNull();
    expect(situacaoDasCobrancas([])).toBeNull();
  });

  it("pagou antes do vencimento: ativa", () => {
    expect(situacaoDasCobrancas([cobranca("2026-10-26", "RECEIVED")])).toBe("ativa");
    expect(situacaoDasCobrancas([cobranca("2026-10-26", "CONFIRMED")])).toBe("ativa");
    expect(situacaoDasCobrancas([cobranca("2026-10-26", "RECEIVED_IN_CASH")])).toBe("ativa");
  });

  it("mês antigo pago não esconde o atual vencido", () => {
    expect(
      situacaoDasCobrancas([
        cobranca("2026-10-26", "RECEIVED"),
        cobranca("2026-11-26", "OVERDUE"),
        cobranca("2026-12-26", "PENDING"),
      ])
    ).toBe("inadimplente");
  });

  it("pagou a vencida atrasado: volta a ficar ativa", () => {
    expect(
      situacaoDasCobrancas([cobranca("2026-10-26", "RECEIVED"), cobranca("2026-11-26", "RECEIVED")])
    ).toBe("ativa");
  });

  it("estorno ou chargeback do pagamento atual: cancelada", () => {
    expect(situacaoDasCobrancas([cobranca("2026-10-26", "REFUNDED")])).toBe("cancelada");
    expect(
      situacaoDasCobrancas([cobranca("2026-10-26", "RECEIVED"), cobranca("2026-11-26", "CHARGEBACK_REQUESTED")])
    ).toBe("cancelada");
  });

  it("estorno de um mês antigo não derruba o mês atual pago", () => {
    expect(
      situacaoDasCobrancas([cobranca("2026-10-26", "REFUNDED"), cobranca("2026-11-26", "RECEIVED")])
    ).toBe("ativa");
  });
});
