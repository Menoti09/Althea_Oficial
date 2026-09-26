import { createClient } from "@/lib/supabase/server";
import {
  AsaasErro,
  asaasConfigurado,
  buscarAssinatura,
  lerReferencia,
  listarCobrancasDaAssinatura,
  situacaoDasCobrancas,
} from "./client";

// Plano B do webhook: consulta direto no Asaas se a assinatura da clínica já
// foi paga e, se foi, libera o plano. Cobre aviso perdido (fila do webhook
// pausada, token errado, Asaas fora do ar) — sem isso, quem pagou ficava
// preso em "teste grátis" até o próximo aviso chegar.
//
// Mesmas garantias do webhook: o que vale é a resposta da API do Asaas com a
// nossa chave, a assinatura precisa apontar pra ESTA clínica no
// externalReference, e a gravação passa pela RPC que exige o segredo.

export type MotivoFalhaSincronizacao =
  | "token_ausente"
  | "token_divergente"
  | "funcao_ausente"
  | "banco"
  | "asaas";

export type Sincronizacao =
  /** assinatura criada, nenhuma cobrança paga ainda */
  | { estado: "aguardando" }
  /** acabou de ser liberada nesta requisição */
  | { estado: "liberada"; plano: string }
  /** assinatura removida/inativa no Asaas ou de outra clínica — nada a fazer */
  | { estado: "inativa" }
  | { estado: "falha"; motivo: MotivoFalhaSincronizacao };

/** Código do PostgREST pra "função não encontrada" (migration não rodou). */
const PGRST_FUNCAO_AUSENTE = "PGRST202";

export async function sincronizarAssinatura(
  clinicaId: string,
  subscriptionId: string
): Promise<Sincronizacao> {
  if (!asaasConfigurado()) return { estado: "inativa" };

  let plano: string;
  try {
    const assinatura = await buscarAssinatura(subscriptionId);
    const ref = lerReferencia(assinatura.externalReference);
    if (!ref || ref.clinicaId !== clinicaId || assinatura.deleted || assinatura.status !== "ACTIVE") {
      return { estado: "inativa" };
    }

    const { data: cobrancas } = await listarCobrancasDaAssinatura(subscriptionId);
    // Mesma regra do webhook: mês antigo pago não libera quem está com a
    // fatura atual vencida ou estornada.
    const situacao = situacaoDasCobrancas(cobrancas);
    if (situacao === "cancelada") return { estado: "inativa" };
    if (situacao !== "ativa") return { estado: "aguardando" };
    plano = ref.plano;
  } catch (e) {
    console.error("sincronizarAssinatura: falha ao consultar o Asaas", e instanceof AsaasErro ? e.corpo : e);
    return { estado: "falha", motivo: "asaas" };
  }

  const segredo = process.env.ASAAS_WEBHOOK_TOKEN?.trim();
  if (!segredo) {
    console.error("sincronizarAssinatura: ASAAS_WEBHOOK_TOKEN não configurado");
    return { estado: "falha", motivo: "token_ausente" };
  }

  const supabase = createClient();
  const { error } = await supabase.rpc("asaas_atualizar_status", {
    p_segredo: segredo,
    p_clinica_id: clinicaId,
    p_subscription_id: subscriptionId,
    p_status: "ativa",
    p_plano: plano,
  });

  if (error) {
    console.error("sincronizarAssinatura: falha ao liberar plano", error);
    if (error.code === PGRST_FUNCAO_AUSENTE) return { estado: "falha", motivo: "funcao_ausente" };
    if (error.message.includes("Não autorizado")) return { estado: "falha", motivo: "token_divergente" };
    return { estado: "falha", motivo: "banco" };
  }

  return { estado: "liberada", plano };
}
