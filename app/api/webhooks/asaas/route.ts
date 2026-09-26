import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { COBRANCA_PAGA, buscarAssinatura, buscarCobranca, lerReferencia } from "@/lib/asaas/client";

// Webhook do Asaas. Duas camadas:
// 1) o header asaas-access-token precisa bater com ASAAS_WEBHOOK_TOKEN;
// 2) nada do corpo é usado como verdade — pagamento e assinatura são
//    reconsultados na API do Asaas com a nossa chave antes de mudar status.
// A escrita no banco passa pela RPC asaas_atualizar_status (migration 020),
// que exige o mesmo segredo — o projeto não usa service role key.

type StatusAssinatura = "ativa" | "inadimplente" | "cancelada";

interface EventoAsaas {
  event?: string;
  payment?: { id?: string };
  subscription?: { id?: string };
}

const PAGOU = new Set(["PAYMENT_CONFIRMED", "PAYMENT_RECEIVED"]);
const ATRASOU = new Set(["PAYMENT_OVERDUE"]);
const CANCELOU = new Set(["SUBSCRIPTION_INACTIVATED", "SUBSCRIPTION_DELETED"]);

async function resolver(evento: EventoAsaas): Promise<{
  subscriptionId: string;
  status: StatusAssinatura;
} | null> {
  const tipo = evento.event ?? "";

  if ((PAGOU.has(tipo) || ATRASOU.has(tipo)) && evento.payment?.id) {
    const cobranca = await buscarCobranca(evento.payment.id);
    if (!cobranca.subscription) return null;
    if (COBRANCA_PAGA.has(cobranca.status)) {
      return { subscriptionId: cobranca.subscription, status: "ativa" };
    }
    if (cobranca.status === "OVERDUE") {
      return { subscriptionId: cobranca.subscription, status: "inadimplente" };
    }
    return null;
  }

  if (CANCELOU.has(tipo) && evento.subscription?.id) {
    return { subscriptionId: evento.subscription.id, status: "cancelada" };
  }

  return null;
}

export async function POST(request: Request) {
  // trim: espaço/quebra de linha grudado ao colar o token (na Vercel ou no
  // Asaas) é o erro mais comum de configuração e fazia todo aviso dar 401.
  const segredo = process.env.ASAAS_WEBHOOK_TOKEN?.trim();
  const recebido = request.headers.get("asaas-access-token")?.trim();
  // Sem a env var é erro de configuração nosso, não do Asaas: 503 separa os
  // dois casos (dá pra conferir de fora, sem abrir o log da Vercel).
  if (!segredo) {
    console.error("webhook asaas: ASAAS_WEBHOOK_TOKEN não configurado");
    return NextResponse.json({ erro: "webhook não configurado" }, { status: 503 });
  }
  if (recebido !== segredo) {
    console.warn("webhook asaas: token recusado", {
      recebido: Boolean(recebido),
      tamanhos: [segredo.length, recebido?.length ?? 0],
    });
    return NextResponse.json({ erro: "não autorizado" }, { status: 401 });
  }

  let evento: EventoAsaas;
  try {
    evento = await request.json();
  } catch {
    return NextResponse.json({ ok: true });
  }

  try {
    const alvo = await resolver(evento);
    if (!alvo) return NextResponse.json({ ok: true, ignorado: evento.event ?? null });

    const assinatura = await buscarAssinatura(alvo.subscriptionId);
    const ref = lerReferencia(assinatura.externalReference);
    if (!ref) {
      console.warn("webhook asaas: assinatura sem referencia de clinica", alvo.subscriptionId);
      return NextResponse.json({ ok: true, ignorado: "sem_referencia" });
    }

    // Cancelamento só vale se o Asaas confirmar que a assinatura não está mais ativa.
    if (alvo.status === "cancelada" && !assinatura.deleted && assinatura.status === "ACTIVE") {
      return NextResponse.json({ ok: true, ignorado: "ainda_ativa" });
    }

    const supabase = createClient();
    const { error } = await supabase.rpc("asaas_atualizar_status", {
      p_segredo: segredo,
      p_clinica_id: ref.clinicaId,
      p_subscription_id: alvo.subscriptionId,
      p_status: alvo.status,
      p_plano: ref.plano,
    });

    if (error) {
      console.error("webhook asaas: falha ao atualizar clinica", error);
      return NextResponse.json({ erro: "falha ao atualizar" }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("webhook asaas: erro ao processar evento", evento.event, e);
    return NextResponse.json({ erro: "falha ao processar" }, { status: 500 });
  }
}
