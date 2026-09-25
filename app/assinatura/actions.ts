"use server";

import { createClient } from "@/lib/supabase/server";
import { getAuthUser, getClinicaId } from "@/lib/auth/get-clinica";
import { erro } from "@/lib/i18n/server";
import { PLANOS } from "@/lib/planos/config";
import { todaySP } from "@/lib/calculos";
import {
  AsaasErro,
  asaasConfigurado,
  buscarAssinatura,
  criarAssinatura,
  criarCliente,
  lerReferencia,
  listarCobrancasDaAssinatura,
  montarReferencia,
  removerAssinatura,
} from "@/lib/asaas/client";

interface CheckoutResult {
  error: string | null;
  url?: string;
}

function somenteDigitos(valor: string): string {
  return valor.replace(/\D/g, "");
}

/** Link da primeira cobrança em aberto (pendente ou vencida) da assinatura. */
async function faturaEmAberto(subscriptionId: string): Promise<string | null> {
  const { data } = await listarCobrancasDaAssinatura(subscriptionId);
  const aberta = data
    .filter((c) => c.status === "PENDING" || c.status === "OVERDUE")
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0];
  return aberta?.invoiceUrl ?? null;
}

export async function iniciarAssinatura(input: { plano: string; cpfCnpj: string }): Promise<CheckoutResult> {
  if (!asaasConfigurado()) {
    return { error: erro("Pagamento online ainda não está disponível. Fale com a gente pelo WhatsApp.") };
  }

  const plano = PLANOS.find((p) => p.id === input.plano);
  if (!plano) return { error: erro("Plano inválido.") };

  const cpfCnpj = somenteDigitos(input.cpfCnpj);
  if (cpfCnpj.length !== 11 && cpfCnpj.length !== 14) {
    return { error: erro("Informe um CPF ou CNPJ válido.") };
  }

  const user = await getAuthUser();
  if (!user) return { error: erro("Sessão expirada. Faça login novamente.") };

  const supabase = createClient();
  const clinicaId = await getClinicaId();
  const { data: clinica, error: clinicaError } = await supabase
    .from("clinicas")
    .select("nome, trial_termina_em, asaas_customer_id, asaas_subscription_id")
    .eq("id", clinicaId)
    .single();

  if (clinicaError || !clinica) {
    console.error("iniciarAssinatura: falha ao buscar clinica", clinicaError);
    return { error: erro("Não foi possível iniciar a assinatura. Tente novamente.") };
  }

  try {
    // Já tem assinatura: mesmo plano -> reaproveita a fatura em aberto;
    // plano diferente -> remove a antiga e cria outra com o valor novo.
    if (clinica.asaas_subscription_id) {
      const atual = await buscarAssinatura(clinica.asaas_subscription_id).catch(() => null);
      const ref = lerReferencia(atual?.externalReference ?? null);
      if (atual && !atual.deleted && atual.status === "ACTIVE") {
        if (ref?.plano === plano.id) {
          const url = await faturaEmAberto(atual.id);
          if (url) return { error: null, url };
          return { error: erro("Sua assinatura já está ativa e sem cobranças em aberto.") };
        }
        await removerAssinatura(atual.id);
      }
    }

    let customerId = clinica.asaas_customer_id as string | null;
    if (!customerId) {
      const cliente = await criarCliente({
        name: clinica.nome,
        cpfCnpj,
        email: user.email ?? undefined,
        externalReference: clinicaId,
      });
      customerId = cliente.id;
    }

    // Em teste grátis, a primeira cobrança vence só quando o teste acaba —
    // quem assina antes não paga em dobro.
    const hoje = todaySP();
    const fimTrial = clinica.trial_termina_em ? String(clinica.trial_termina_em).slice(0, 10) : null;
    const nextDueDate = fimTrial && fimTrial > hoje ? fimTrial : hoje;

    const assinatura = await criarAssinatura({
      customer: customerId,
      value: plano.precoMensal,
      nextDueDate,
      description: `Althea — plano ${plano.nome}`,
      externalReference: montarReferencia(clinicaId, plano.id),
    });

    const { error: rpcError } = await supabase.rpc("registrar_assinatura_asaas", {
      p_customer_id: customerId,
      p_subscription_id: assinatura.id,
      p_plano: plano.id,
    });
    if (rpcError) {
      console.error("iniciarAssinatura: falha ao registrar ids do Asaas", rpcError);
    }

    const url = await faturaEmAberto(assinatura.id);
    if (!url) return { error: erro("Assinatura criada, mas a fatura ainda não foi gerada. Tente de novo em instantes.") };
    return { error: null, url };
  } catch (e) {
    console.error("iniciarAssinatura: erro na API do Asaas", e instanceof AsaasErro ? e.corpo : e);
    if (e instanceof AsaasErro && e.status === 400 && e.corpo.includes("cpfCnpj")) {
      return { error: erro("Informe um CPF ou CNPJ válido.") };
    }
    return { error: erro("Não foi possível iniciar a assinatura. Tente novamente.") };
  }
}
