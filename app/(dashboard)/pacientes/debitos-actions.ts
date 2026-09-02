"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getClinicaId } from "@/lib/auth/get-clinica";

interface ActionResult {
  error: string | null;
}

export async function createDebito(input: {
  pacienteId: string;
  descricao: string;
  valor: number;
  dataVencimento?: string | null;
}): Promise<ActionResult> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Sessão expirada." };

  if (!input.descricao.trim() || input.valor <= 0) {
    return { error: "Descrição e valor são obrigatórios." };
  }

  const { error } = await supabase.from("debitos").insert({
    clinica_id: await getClinicaId(),
    paciente_id: input.pacienteId,
    descricao: input.descricao.trim(),
    valor: input.valor,
    data_vencimento: input.dataVencimento || null,
    saldo_aberto: input.valor,
  });

  if (error) {
    console.error("createDebito:", error);
    return { error: "Erro ao criar débito." };
  }

  revalidatePath("/pacientes");
  return { error: null };
}
