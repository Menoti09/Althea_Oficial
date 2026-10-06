"use server";

import { revalidatePath } from "next/cache";
import { erro } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import { getClinicaId } from "@/lib/auth/get-clinica";
import { semPermissao } from "@/lib/auth/permissoes";

interface ActionResult {
  error: string | null;
}

export async function createNotaFiscal(input: {
  descricao: string;
  valor: number;
  pacienteId: string | null;
}): Promise<ActionResult> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: erro("Sessão expirada. Faça login novamente.") };
  const bloqueio = await semPermissao("notasFiscais");
  if (bloqueio) return { error: bloqueio };

  if (!input.descricao.trim()) {
    return { error: erro("Informe uma descrição.") };
  }
  if (!Number.isFinite(input.valor) || input.valor <= 0) {
    return { error: erro("Informe um valor válido.") };
  }

  const { error } = await supabase.from("notas_fiscais").insert({
    clinica_id: await getClinicaId(),
    paciente_id: input.pacienteId,
    descricao: input.descricao.trim(),
    valor: input.valor,
    status: "registrada",
  });

  if (error) {
    console.error("createNotaFiscal:", error);
    return { error: erro("Não foi possível registrar a nota. Tente novamente.") };
  }

  revalidatePath("/notas-fiscais");
  return { error: null };
}

export async function cancelarNotaFiscal(id: string): Promise<ActionResult> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: erro("Sessão expirada. Faça login novamente.") };
  const bloqueio = await semPermissao("notasFiscais");
  if (bloqueio) return { error: bloqueio };

  const clinicaId = await getClinicaId();

  const { error } = await supabase
    .from("notas_fiscais")
    .update({ status: "cancelada" })
    .eq("id", id)
    .eq("clinica_id", clinicaId);

  if (error) {
    console.error("cancelarNotaFiscal:", error);
    return { error: erro("Não foi possível cancelar a nota.") };
  }

  revalidatePath("/notas-fiscais");
  return { error: null };
}
