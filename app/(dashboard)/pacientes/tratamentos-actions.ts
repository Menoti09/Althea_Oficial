"use server";

import { revalidatePath } from "next/cache";
import { erro } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import { getClinicaId } from "@/lib/auth/get-clinica";
import { semPermissao } from "@/lib/auth/permissoes";

interface ActionResult {
  error: string | null;
}

export async function createTratamento(input: {
  pacienteId: string;
  descricao: string;
  procedimentoId: string | null;
  dente: string | null;
  data: string;
}): Promise<ActionResult> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: erro("Sessão expirada. Faça login novamente.") };
  const bloqueio = await semPermissao("pacientes");
  if (bloqueio) return { error: bloqueio };

  if (!input.descricao.trim()) {
    return { error: erro("Informe uma descrição.") };
  }

  const { error } = await supabase.from("tratamentos").insert({
    clinica_id: await getClinicaId(),
    paciente_id: input.pacienteId,
    procedimento_id: input.procedimentoId,
    descricao: input.descricao.trim(),
    dente: input.dente?.trim() || null,
    data: input.data,
  });

  if (error) {
    console.error("createTratamento:", error);
    return { error: erro("Não foi possível salvar o tratamento. Tente novamente.") };
  }

  revalidatePath("/pacientes");
  return { error: null };
}

export async function updateTratamentoStatus(
  id: string,
  status: "planejado" | "em_andamento" | "concluido"
): Promise<ActionResult> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: erro("Sessão expirada. Faça login novamente.") };
  const bloqueio = await semPermissao("pacientes");
  if (bloqueio) return { error: bloqueio };

  const clinicaId = await getClinicaId();

  const { error } = await supabase
    .from("tratamentos")
    .update({ status })
    .eq("id", id)
    .eq("clinica_id", clinicaId);

  if (error) {
    console.error("updateTratamentoStatus:", error);
    return { error: erro("Não foi possível atualizar o tratamento.") };
  }

  revalidatePath("/pacientes");
  return { error: null };
}
