/**
 * Regra de acesso por plano que não cabe só no `planoEfetivo`: o teste
 * grátis libera o Profissional inteiro, MENOS o Marketing de relacionamento
 * (Clientes RFM, Margem por procedimento e Leads). Esse módulo é só de quem
 * paga o Profissional (decisão do Enzo, 2026-10-15).
 */
export function marketingLiberado(status: {
  statusAssinatura: "trial" | "ativa" | "inadimplente" | "cancelada";
  planoEfetivo: "essencial" | "profissional";
}): boolean {
  return status.statusAssinatura === "ativa" && status.planoEfetivo === "profissional";
}
