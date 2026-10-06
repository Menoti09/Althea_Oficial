"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getMessages } from "@/lib/i18n/server";
import { cnpjValido, somenteDigitos } from "@/lib/documento";
import { mensagemErroEquipe } from "@/lib/equipe/erros-rpc";

export type OnboardingState = { error: string | null };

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

export async function criarClinica(
  _prev: OnboardingState,
  formData: FormData
): Promise<OnboardingState> {
  const t = getMessages().auth.onboarding;
  const nome = String(formData.get("nome") ?? "").trim();
  const regime = String(formData.get("regime") ?? "");
  const especialidade = String(formData.get("especialidade") ?? "");

  if (
    !["odontologia", "medicina", "psicologia", "fisioterapia", "multiprofissional"].includes(
      especialidade
    )
  ) {
    return { error: t.erroArea };
  }
  if (!nome) return { error: t.erroNome };
  if (!["simples_nacional", "lucro_presumido"].includes(regime)) {
    return { error: t.erroRegime };
  }

  const supabase = createClient();

  // Sinalizado na landing (/planos, "Assinar X") antes do cadastro, guardado
  // no metadata do usuário no signUp — sobrevive ao redirecionamento do
  // e-mail de confirmação, que uma query string ou localStorage não
  // sobreviveriam. Não obriga a pessoa a escolher: fica null pra quem só
  // clicou "começar grátis", e o trial libera tudo do mesmo jeito.
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const planoMetadata = user?.user_metadata?.plano_escolhido;
  const planoEscolhido =
    planoMetadata === "essencial" || planoMetadata === "profissional" ? planoMetadata : null;
  // CNPJ informado no cadastro vira o CNPJ da clínica; CPF fica só na conta.
  const documentoMetadata = user?.user_metadata?.documento;
  const cnpj =
    typeof documentoMetadata === "string" && cnpjValido(documentoMetadata)
      ? somenteDigitos(documentoMetadata)
      : null;

  const { error } = await supabase.rpc("criar_clinica", {
    p_nome: nome,
    p_cnpj: cnpj,
    p_regime: regime,
    p_especialidade: especialidade,
    p_plano_escolhido: planoEscolhido,
  });

  if (error) {
    console.error("criar_clinica:", error);
    return { error: t.erroCriar };
  }

  revalidatePath("/", "layout");
  redirect("/dashboard");
}
