"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { mensagemErroEquipe } from "@/lib/equipe/erros-rpc";

/** Aceita o convite de uma clínica (RPC aceitar_convite, migration 022): o
 *  banco confere se o convite é pro e-mail confirmado de quem está logado. */
export async function aceitarConvite(conviteId: string): Promise<{ error: string | null }> {
  const supabase = createClient();
  const { error } = await supabase.rpc("aceitar_convite", { p_convite: conviteId });

  if (error) {
    console.error("aceitar_convite:", error);
    return { error: mensagemErroEquipe(error, "Não foi possível aceitar o convite. Tente novamente.") };
  }

  revalidatePath("/", "layout");
  return { error: null };
}
