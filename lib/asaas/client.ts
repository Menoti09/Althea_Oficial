// Cliente mínimo da API v3 do Asaas — só roda no servidor (usa a chave).

const CHAVE = process.env.ASAAS_API_KEY?.trim() ?? "";

/** Ambiente segue a própria chave quando ela diz qual é ($aact_prod_ /
 *  $aact_hmlg_) — chave real apontando pro sandbox (ou o contrário) só dá
 *  401. Chave sem prefixo: ASAAS_AMBIENTE=producao usa a API real; qualquer
 *  outro valor (ou ausente) usa o sandbox, pra ninguém cobrar por engano. */
function usaProducao(): boolean {
  if (CHAVE.startsWith("$aact_prod_")) return true;
  if (CHAVE.startsWith("$aact_hmlg_")) return false;
  const ambiente = (process.env.ASAAS_AMBIENTE ?? "").trim().toLowerCase();
  return ["producao", "produção", "production"].includes(ambiente);
}

const BASE_URL = usaProducao() ? "https://api.asaas.com/v3" : "https://api-sandbox.asaas.com/v3";

/** Status de cobrança que contam como pago (Pix/cartão caem como CONFIRMED
 *  ou RECEIVED; baixa manual no painel vira RECEIVED_IN_CASH). */
export const COBRANCA_PAGA = new Set(["CONFIRMED", "RECEIVED", "RECEIVED_IN_CASH"]);

/** Dinheiro devolvido ou contestado: estorno e chargeback. */
const COBRANCA_ESTORNADA = new Set([
  "REFUNDED",
  "REFUND_REQUESTED",
  "REFUND_IN_PROGRESS",
  "CHARGEBACK_REQUESTED",
  "CHARGEBACK_DISPUTE",
  "AWAITING_CHARGEBACK_REVERSAL",
]);

export function asaasConfigurado(): boolean {
  return CHAVE.length > 0;
}

export class AsaasErro extends Error {
  constructor(
    public readonly status: number,
    public readonly corpo: string
  ) {
    super(`Asaas respondeu ${status}`);
  }
}

async function asaas<T>(caminho: string, init?: { method?: string; body?: unknown }): Promise<T> {
  const resposta = await fetch(`${BASE_URL}${caminho}`, {
    method: init?.method ?? "GET",
    headers: {
      access_token: CHAVE,
      "Content-Type": "application/json",
      "User-Agent": "Althea/1.0",
    },
    body: init?.body === undefined ? undefined : JSON.stringify(init.body),
    cache: "no-store",
    // Também roda no carregamento de página (sincronizarAssinatura): Asaas
    // lento não pode travar a navegação.
    signal: AbortSignal.timeout(6000),
  });

  const texto = await resposta.text();
  if (!resposta.ok) throw new AsaasErro(resposta.status, texto);
  return (texto ? JSON.parse(texto) : {}) as T;
}

export interface AsaasCliente {
  id: string;
}

export interface AsaasAssinatura {
  id: string;
  status: string;
  value: number;
  /** vencimento da próxima cobrança que a assinatura ainda vai gerar */
  nextDueDate: string;
  externalReference: string | null;
  deleted?: boolean;
}

export interface AsaasCobranca {
  id: string;
  status: string;
  subscription?: string;
  invoiceUrl: string;
  dueDate: string;
}

export function criarCliente(dados: {
  name: string;
  cpfCnpj: string;
  email?: string;
  externalReference: string;
}) {
  return asaas<AsaasCliente>("/customers", { method: "POST", body: dados });
}

export function criarAssinatura(dados: {
  customer: string;
  value: number;
  nextDueDate: string;
  description: string;
  externalReference: string;
}) {
  // UNDEFINED: a pessoa escolhe Pix, boleto ou cartão na própria fatura.
  return asaas<AsaasAssinatura>("/subscriptions", {
    method: "POST",
    body: { ...dados, billingType: "UNDEFINED", cycle: "MONTHLY" },
  });
}

export function buscarAssinatura(id: string) {
  return asaas<AsaasAssinatura>(`/subscriptions/${encodeURIComponent(id)}`);
}

export function removerAssinatura(id: string) {
  return asaas<{ deleted: boolean }>(`/subscriptions/${encodeURIComponent(id)}`, { method: "DELETE" });
}

export function listarCobrancasDaAssinatura(id: string) {
  return asaas<{ data: AsaasCobranca[] }>(`/subscriptions/${encodeURIComponent(id)}/payments?limit=100`);
}

export function buscarCobranca(id: string) {
  return asaas<AsaasCobranca>(`/payments/${encodeURIComponent(id)}`);
}

/** Situação da assinatura a partir das cobranças dela. Decide a cobrança
 *  mais recente que já teve desfecho (paga, vencida ou estornada) — fatura
 *  futura ainda pendente não conta, e mês antigo pago não esconde o atual
 *  vencido ou estornado. null = nada decidido ainda (só pendentes). */
export function situacaoDasCobrancas(
  cobrancas: AsaasCobranca[]
): "ativa" | "inadimplente" | "cancelada" | null {
  const atual = cobrancas
    .filter((c) => COBRANCA_PAGA.has(c.status) || c.status === "OVERDUE" || COBRANCA_ESTORNADA.has(c.status))
    .sort((a, b) => b.dueDate.localeCompare(a.dueDate))[0];
  if (!atual) return null;
  if (COBRANCA_PAGA.has(atual.status)) return "ativa";
  if (atual.status === "OVERDUE") return "inadimplente";
  return "cancelada";
}

/** externalReference da assinatura = "<clinicaId>|<plano>" — é assim que o
 *  webhook sabe, a partir de um dado vindo do próprio Asaas, qual clínica e
 *  qual plano atualizar. */
export function montarReferencia(clinicaId: string, plano: string): string {
  return `${clinicaId}|${plano}`;
}

export function lerReferencia(ref: string | null): { clinicaId: string; plano: string } | null {
  if (!ref) return null;
  const [clinicaId, plano] = ref.split("|");
  if (!clinicaId || !plano) return null;
  return { clinicaId, plano };
}
