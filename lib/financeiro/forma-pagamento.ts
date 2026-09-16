import type { FormaPagamento } from "@/types/dashboard";

export const FORMA_PAGAMENTO_OPTIONS: { value: FormaPagamento; label: string }[] = [
  { value: "dinheiro_pix", label: "Dinheiro/PIX" },
  { value: "debito", label: "Débito" },
  { value: "credito_vista", label: "Crédito à vista" },
  { value: "credito_parcelado", label: "Crédito parcelado" },
];

export const FORMA_PAGAMENTO_LABELS: Record<FormaPagamento, string> = {
  dinheiro_pix: "Dinheiro/PIX",
  debito: "Débito",
  credito_vista: "Crédito à vista",
  credito_parcelado: "Crédito parcelado",
};

/** Rótulo de exibição pra uma forma de pagamento — parcelado mostra o
 *  número de parcelas (ex.: "Crédito 6x") em vez do rótulo genérico. */
export function formatFormaPagamento(
  formaPagamento: FormaPagamento | null,
  parcelas: number | null
): string {
  if (formaPagamento === null) return "—";
  if (formaPagamento === "credito_parcelado") {
    return parcelas !== null ? `Crédito ${parcelas}x` : "Crédito parcelado";
  }
  return FORMA_PAGAMENTO_LABELS[formaPagamento];
}
