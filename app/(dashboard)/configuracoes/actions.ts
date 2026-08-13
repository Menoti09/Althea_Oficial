"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getClinicaId } from "@/lib/auth/get-clinica";

interface UpdateConfiguracoesInput {
  custoFixoMensal: number | null;
  horasUteisMes: number | null;
  custoHoraPadrao: number | null;
}

interface UpdateConfiguracoesResult {
  error: string | null;
}

function isValidOrNull(value: number | null): boolean {
  return value === null || (Number.isFinite(value) && value >= 0);
}

export async function updateConfiguracoes(
  input: UpdateConfiguracoesInput
): Promise<UpdateConfiguracoesResult> {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Sessão expirada. Faça login novamente." };
  }

  if (
    !isValidOrNull(input.custoFixoMensal) ||
    !isValidOrNull(input.horasUteisMes) ||
    !isValidOrNull(input.custoHoraPadrao)
  ) {
    return { error: "Informe valores válidos." };
  }

  if (input.horasUteisMes !== null && input.horasUteisMes <= 0) {
    return { error: "As horas de atendimento por mês devem ser maiores que zero." };
  }

  const { error } = await supabase
    .from("clinicas")
    .update({
      custo_fixo_mensal: input.custoFixoMensal,
      horas_uteis_mes: input.horasUteisMes,
      custo_hora_padrao: input.custoHoraPadrao,
    })
    .eq("id", await getClinicaId());

  if (error) {
    console.error("updateConfiguracoes: falha ao atualizar clinicas", error);
    return { error: "Não foi possível salvar as configurações. Tente novamente." };
  }

  revalidatePath("/configuracoes");
  revalidatePath("/procedimentos");

  return { error: null };
}
