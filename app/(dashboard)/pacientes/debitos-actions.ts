"use server";

import { revalidatePath } from "next/cache";
import { erro } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import { getClinicaId } from "@/lib/auth/get-clinica";
import { semPermissao } from "@/lib/auth/permissoes";

interface ActionResult {
  error: string | null;
}

export async function createDebito(input: {
  pacienteId: string;
  descricao: string;
  valor: number;
  vencimento?: string | null;
}): Promise<ActionResult> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: erro("Sessão expirada. Faça login novamente.") };
  const bloqueio = await semPermissao("pacientes");
  if (bloqueio) return { error: bloqueio };

  if (!input.descricao.trim() || input.valor <= 0) {
    return { error: erro("Descrição e valor são obrigatórios.") };
  }

  // Colunas reais da tabela debitos (ver supabase/migrations/011_debitos.sql):
  // nao existe data_vencimento (e' "vencimento") nem saldo_aberto (isso e'
  // calculado pela view debitos_com_saldo a partir dos pagamentos, nunca
  // inserido direto).
  const { error } = await supabase.from("debitos").insert({
    clinica_id: await getClinicaId(),
    paciente_id: input.pacienteId,
    descricao: input.descricao.trim(),
    valor: input.valor,
    vencimento: input.vencimento || null,
  });

  if (error) {
    console.error("createDebito:", error);
    return { error: erro("Não foi possível criar o débito. Tente novamente.") };
  }

  revalidatePath("/pacientes");
  return { error: null };
}
