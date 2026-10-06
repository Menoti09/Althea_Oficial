"use server";

import { revalidatePath } from "next/cache";
import { erro } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import { getClinicaId } from "@/lib/auth/get-clinica";
import { semPermissaoDeGestor } from "@/lib/auth/permissoes";

export interface TaxasRecebimentoInput {
  taxaDebito: number;
  taxaCreditoVista: number;
  taxaCreditoParcelado: number;
  usaAntecipacao: boolean;
  taxaAntecipacao: number;
  mixDinheiroPix: number;
  mixDebito: number;
  mixCreditoVista: number;
  mixCreditoParcelado: number;
}

export interface UpdateConfiguracoesInput {
  custoFixoMensal: number | null;
  horasUteisMes: number | null;
  custoHoraPadrao: number | null;
  /** Omitido quando as colunas de taxa/mix ainda não existem no banco
   *  (migration 012 pendente) ou quando a leitura delas falhou — nesse
   *  caso o update só toca nas 3 colunas de custo fixo. */
  taxas?: TaxasRecebimentoInput;
}

interface UpdateConfiguracoesResult {
  error: string | null;
}

function isValidOrNull(value: number | null): boolean {
  return value === null || (Number.isFinite(value) && value >= 0);
}

function isValidPercent(value: number): boolean {
  return Number.isFinite(value) && value >= 0;
}

export async function updateConfiguracoes(
  input: UpdateConfiguracoesInput
): Promise<UpdateConfiguracoesResult> {
  const bloqueio = await semPermissaoDeGestor();
  if (bloqueio) return { error: bloqueio };

  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: erro("Sessão expirada. Faça login novamente.") };
  }

  if (
    !isValidOrNull(input.custoFixoMensal) ||
    !isValidOrNull(input.horasUteisMes) ||
    !isValidOrNull(input.custoHoraPadrao)
  ) {
    return { error: erro("Informe valores válidos.") };
  }

  if (input.horasUteisMes !== null && input.horasUteisMes <= 0) {
    return { error: erro("As horas de atendimento por mês devem ser maiores que zero.") };
  }

  const updatePayload: Record<string, unknown> = {
    custo_fixo_mensal: input.custoFixoMensal,
    horas_uteis_mes: input.horasUteisMes,
    custo_hora_padrao: input.custoHoraPadrao,
  };

  if (input.taxas) {
    const t = input.taxas;

    if (
      !isValidPercent(t.taxaDebito) ||
      !isValidPercent(t.taxaCreditoVista) ||
      !isValidPercent(t.taxaCreditoParcelado) ||
      !isValidPercent(t.taxaAntecipacao) ||
      !isValidPercent(t.mixDinheiroPix) ||
      !isValidPercent(t.mixDebito) ||
      !isValidPercent(t.mixCreditoVista) ||
      !isValidPercent(t.mixCreditoParcelado)
    ) {
      return { error: erro("Informe percentuais válidos nas taxas de recebimento.") };
    }

    const somaMix =
      t.mixDinheiroPix + t.mixDebito + t.mixCreditoVista + t.mixCreditoParcelado;

    if (Math.abs(somaMix - 100) > 0.01) {
      return {
        error: `Os percentuais de mix de recebimento devem somar 100% (hoje somam ${somaMix.toFixed(1)}%).`,
      };
    }

    updatePayload.taxa_debito = t.taxaDebito;
    updatePayload.taxa_credito_vista = t.taxaCreditoVista;
    updatePayload.taxa_credito_parcelado = t.taxaCreditoParcelado;
    updatePayload.usa_antecipacao = t.usaAntecipacao;
    updatePayload.taxa_antecipacao = t.taxaAntecipacao;
    updatePayload.mix_dinheiro_pix = t.mixDinheiroPix;
    updatePayload.mix_debito = t.mixDebito;
    updatePayload.mix_credito_vista = t.mixCreditoVista;
    updatePayload.mix_credito_parcelado = t.mixCreditoParcelado;
  }

  const { error } = await supabase
    .from("clinicas")
    .update(updatePayload)
    .eq("id", await getClinicaId());

  if (error) {
    console.error("updateConfiguracoes: falha ao atualizar clinicas", error);
    return { error: erro("Não foi possível salvar as configurações. Tente novamente.") };
  }

  revalidatePath("/configuracoes");
  revalidatePath("/procedimentos");

  return { error: null };
}
