"use server";

import { revalidatePath } from "next/cache";
import { erro } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import { getClinicaId } from "@/lib/auth/get-clinica";
import { semPermissaoDeGestor } from "@/lib/auth/permissoes";

interface ActionResult {
  error: string | null;
}

function revalidarTudo() {
  revalidatePath("/configuracoes");
  revalidatePath("/pacientes");
  revalidatePath("/dashboard");
}

export async function criarConvenio(input: {
  nome: string;
  prazoRecebimentoDias: number;
}): Promise<ActionResult> {
  const bloqueio = await semPermissaoDeGestor();
  if (bloqueio) return { error: bloqueio };

  const nome = input.nome.trim();
  if (!nome) return { error: erro("Informe o nome do convênio.") };
  if (!Number.isInteger(input.prazoRecebimentoDias) || input.prazoRecebimentoDias < 0 || input.prazoRecebimentoDias > 365) {
    return { error: erro("Prazo de recebimento deve ser entre 0 e 365 dias.") };
  }

  const supabase = createClient();
  const { error } = await supabase.from("convenios").insert({
    clinica_id: await getClinicaId(),
    nome,
    prazo_recebimento_dias: input.prazoRecebimentoDias,
  });

  if (error) {
    console.error("criarConvenio:", error);
    if (error.code === "23505") return { error: erro("Já existe um convênio com esse nome.") };
    return { error: erro("Não foi possível cadastrar o convênio. Tente novamente.") };
  }

  revalidarTudo();
  return { error: null };
}

export async function removerConvenio(id: string): Promise<ActionResult> {
  const bloqueio = await semPermissaoDeGestor();
  if (bloqueio) return { error: bloqueio };

  const supabase = createClient();
  const { error } = await supabase
    .from("convenios")
    .delete()
    .eq("id", id)
    .eq("clinica_id", await getClinicaId());

  if (error) {
    console.error("removerConvenio:", error);
    return { error: erro("Não foi possível remover o convênio. Tente novamente.") };
  }

  revalidarTudo();
  return { error: null };
}

/** valor null remove o preço — o procedimento volta a usar o preço particular. */
export async function salvarPrecoConvenio(input: {
  convenioId: string;
  procedimentoId: string;
  valor: number | null;
}): Promise<ActionResult> {
  const bloqueio = await semPermissaoDeGestor();
  if (bloqueio) return { error: bloqueio };

  const supabase = createClient();
  const clinicaId = await getClinicaId();

  if (input.valor === null) {
    const { error } = await supabase
      .from("convenio_precos")
      .delete()
      .eq("clinica_id", clinicaId)
      .eq("convenio_id", input.convenioId)
      .eq("procedimento_id", input.procedimentoId);

    if (error) {
      console.error("salvarPrecoConvenio (delete):", error);
      return { error: erro("Não foi possível salvar. Tente novamente.") };
    }
  } else {
    if (!Number.isFinite(input.valor) || input.valor < 0) {
      return { error: erro("Valor inválido.") };
    }

    const { error } = await supabase.from("convenio_precos").upsert(
      {
        clinica_id: clinicaId,
        convenio_id: input.convenioId,
        procedimento_id: input.procedimentoId,
        valor: input.valor,
      },
      { onConflict: "convenio_id,procedimento_id" }
    );

    if (error) {
      console.error("salvarPrecoConvenio (upsert):", error);
      return { error: erro("Não foi possível salvar. Tente novamente.") };
    }
  }

  revalidarTudo();
  return { error: null };
}
