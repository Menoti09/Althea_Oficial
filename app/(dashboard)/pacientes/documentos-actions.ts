"use server";

import { revalidatePath } from "next/cache";
import { erro } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import { getClinicaId } from "@/lib/auth/get-clinica";
import { semPermissao } from "@/lib/auth/permissoes";

interface ActionResult {
  error: string | null;
}

export type DocumentoTipo = "contrato" | "termo_consentimento" | "receituario" | "atestado";

export async function createDocumento(input: {
  pacienteId: string;
  tipo: DocumentoTipo;
  titulo: string;
  conteudo: string;
}): Promise<ActionResult> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: erro("Sessão expirada. Faça login novamente.") };
  const bloqueio = await semPermissao("pacientes");
  if (bloqueio) return { error: bloqueio };

  if (!input.titulo.trim()) {
    return { error: erro("Informe um título.") };
  }
  if (!input.conteudo.trim()) {
    return { error: erro("Informe o conteúdo do documento.") };
  }

  const { error } = await supabase.from("documentos_paciente").insert({
    clinica_id: await getClinicaId(),
    paciente_id: input.pacienteId,
    tipo: input.tipo,
    titulo: input.titulo.trim(),
    conteudo: input.conteudo.trim(),
    criado_por: user.id,
  });

  if (error) {
    console.error("createDocumento:", error);
    return { error: erro("Não foi possível salvar o documento. Tente novamente.") };
  }

  revalidatePath("/pacientes");
  return { error: null };
}

export async function deleteDocumento(id: string): Promise<ActionResult> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: erro("Sessão expirada. Faça login novamente.") };
  const bloqueio = await semPermissao("pacientes");
  if (bloqueio) return { error: bloqueio };

  const { error } = await supabase
    .from("documentos_paciente")
    .delete()
    .eq("id", id)
    .eq("clinica_id", await getClinicaId());

  if (error) {
    console.error("deleteDocumento:", error);
    return { error: erro("Não foi possível remover o documento. Tente novamente.") };
  }

  revalidatePath("/pacientes");
  return { error: null };
}
