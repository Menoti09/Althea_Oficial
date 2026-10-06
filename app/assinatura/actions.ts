"use server";

import { createClient } from "@/lib/supabase/server";
import { getAuthUser, getClinicaId } from "@/lib/auth/get-clinica";
import { semPermissaoDeGestor } from "@/lib/auth/permissoes";
import { erro } from "@/lib/i18n/server";
import { PLANOS } from "@/lib/planos/config";
import { todaySP } from "@/lib/calculos";
import {
  AsaasErro,
  type AsaasAssinatura,
  type AsaasCobranca,
  asaasConfigurado,
  buscarAssinatura,
  criarAssinatura,
  criarCliente,
  lerReferencia,
  listarCobrancasDaAssinatura,
  montarReferencia,
  removerAssinatura,
} from "@/lib/asaas/client";

import { somenteDigitos, tipoDocumento } from "@/lib/documento";

interface CheckoutResult {
  error: string | null;
  url?: string;
}

/** Primeira cobrança em aberto (pendente ou vencida) da assinatura. */
async function cobrancaEmAberto(subscriptionId: string): Promise<AsaasCobranca | null> {
  const { data } = await listarCobrancasDaAssinatura(subscriptionId);
  return (
    data
      .filter((c) => c.status === "PENDING" || c.status === "OVERDUE")
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0] ?? null
  );
}

async function faturaEmAberto(subscriptionId: string): Promise<string | null> {
  return (await cobrancaEmAberto(subscriptionId))?.invoiceUrl ?? null;
}

export async function iniciarAssinatura(input: { plano: string; cpfCnpj: string }): Promise<CheckoutResult> {
  if (!asaasConfigurado()) {
    return { error: erro("Pagamento online ainda não está disponível. Fale com a gente pelo WhatsApp.") };
  }

  const plano = PLANOS.find((p) => p.id === input.plano);
  if (!plano) return { error: erro("Plano inválido.") };

  const cpfCnpj = somenteDigitos(input.cpfCnpj);
  if (!tipoDocumento(cpfCnpj)) {
    return { error: erro("Informe um CPF ou CNPJ válido.") };
  }

  const user = await getAuthUser();
  if (!user) return { error: erro("Sessão expirada. Faça login novamente.") };
  const bloqueio = await semPermissaoDeGestor();
  if (bloqueio) return { error: bloqueio };

  const supabase = createClient();
  const clinicaId = await getClinicaId();
  const { data: clinica, error: clinicaError } = await supabase
    .from("clinicas")
    .select("nome, trial_termina_em, status_assinatura, asaas_customer_id, asaas_subscription_id")
    .eq("id", clinicaId)
    .single();

  if (clinicaError || !clinica) {
    console.error("iniciarAssinatura: falha ao buscar clinica", clinicaError);
    return { error: erro("Não foi possível iniciar a assinatura. Tente novamente.") };
  }

  try {
    const pagante = clinica.status_assinatura === "ativa";
    const hoje = todaySP();

    // Já tem assinatura: mesmo plano -> reaproveita a fatura em aberto;
    // plano diferente (ou mesmo plano sem fatura, ex.: depois de estorno) ->
    // cria outra e só então remove a antiga.
    let antiga: AsaasAssinatura | null = null;
    if (clinica.asaas_subscription_id) {
      const atual = await buscarAssinatura(clinica.asaas_subscription_id).catch(() => null);
      if (atual && !atual.deleted && atual.status === "ACTIVE") {
        const ref = lerReferencia(atual.externalReference);
        if (ref?.plano === plano.id) {
          const url = await faturaEmAberto(atual.id);
          if (url) return { error: null, url };
          if (pagante) return { error: erro("Sua assinatura já está ativa e sem cobranças em aberto.") };
        }
        antiga = atual;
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

    // Primeira cobrança do plano novo:
    // - quem já paga e está trocando de plano: na data da próxima cobrança
    //   da assinatura atual (o período pago continua valendo; nada vence
    //   hoje e nada é cobrado em dobro);
    // - em teste grátis: quando o teste acaba (quem assina antes não paga
    //   em dobro);
    // - senão, hoje.
    const fimTrial = clinica.trial_termina_em ? String(clinica.trial_termina_em).slice(0, 10) : null;
    let nextDueDate = fimTrial && fimTrial > hoje ? fimTrial : hoje;
    if (pagante && antiga) {
      const proxima = (await cobrancaEmAberto(antiga.id))?.dueDate ?? antiga.nextDueDate;
      if (proxima > hoje) nextDueDate = proxima;
    }

    const assinatura = await criarAssinatura({
      customer: customerId,
      value: plano.precoMensal,
      nextDueDate,
      description: `Althea (plano ${plano.nome})`,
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

    // Remove a antiga só depois de a clínica apontar pra nova: o aviso de
    // remoção que o Asaas manda precisa encontrar a assinatura nova já
    // registrada, senão marcaria a clínica como cancelada.
    if (antiga) {
      await removerAssinatura(antiga.id).catch((e) =>
        console.error("iniciarAssinatura: falha ao remover assinatura antiga", antiga?.id, e instanceof AsaasErro ? e.corpo : e)
      );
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
