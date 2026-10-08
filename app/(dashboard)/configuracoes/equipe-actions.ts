"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getAuthUser, getClinicaId } from "@/lib/auth/get-clinica";
import { semPermissaoDeGestor } from "@/lib/auth/permissoes";
import { mensagemErroEquipe } from "@/lib/equipe/erros-rpc";
import { enviarEmailConvite } from "@/lib/equipe/enviar-convite";
import { erro } from "@/lib/i18n/server";
import { sanitizarModulos } from "@/lib/permissoes";

interface ActionResult {
  error: string | null;
}

interface ConviteResult extends ActionResult {
  /** Convite salvo, mas o e-mail não saiu (o motivo) — dá pra reenviar. */
  emailNaoEnviado: string | null;
}

/** Gestão da equipe: tudo passa pelas RPCs da migration 022, que conferem
 *  de novo no banco se quem chama é o gestor. */

/** Quem aparece no e-mail do convite: a clínica e o gestor que convidou. */
async function remetenteDoConvite(): Promise<{ clinicaNome: string; gestorNome: string | null }> {
  const supabase = createClient();
  const [clinicaId, user] = await Promise.all([getClinicaId(), getAuthUser()]);
  const [{ data: clinica }, { data: gestor }] = await Promise.all([
    supabase.from("clinicas").select("nome").eq("id", clinicaId).single(),
    supabase.from("usuarios").select("nome").eq("id", user?.id ?? "").maybeSingle(),
  ]);
  const gestorNome = typeof gestor?.nome === "string" ? gestor.nome.trim() : "";
  return {
    clinicaNome: (clinica?.nome as string | undefined) ?? "Sua clínica",
    gestorNome: gestorNome || null,
  };
}

export async function convidarFuncionario(input: {
  email: string;
  nome: string;
  modulos: string[];
}): Promise<ConviteResult> {
  const bloqueio = await semPermissaoDeGestor();
  if (bloqueio) return { error: bloqueio, emailNaoEnviado: null };

  const email = input.email.trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: erro("Informe um e-mail válido."), emailNaoEnviado: null };
  const modulos = sanitizarModulos(input.modulos);
  if (modulos.length === 0) return { error: erro("Selecione pelo menos um módulo."), emailNaoEnviado: null };
  const nome = input.nome.trim() || null;

  const supabase = createClient();
  const { error } = await supabase.rpc("criar_convite", {
    p_email: email,
    p_nome: nome,
    p_modulos: modulos,
  });

  if (error) {
    console.error("convidarFuncionario:", error);
    return {
      error: mensagemErroEquipe(error, "Não foi possível criar o convite. Tente novamente."),
      emailNaoEnviado: null,
    };
  }

  const emailNaoEnviado = await enviarEmailConvite({ email, nome, ...(await remetenteDoConvite()) });

  revalidatePath("/configuracoes");
  return { error: null, emailNaoEnviado };
}

/** Manda de novo o e-mail de um convite pendente (não chegou, foi pro spam,
 *  ou o link expirou). */
export async function reenviarConvite(conviteId: string): Promise<ActionResult> {
  const bloqueio = await semPermissaoDeGestor();
  if (bloqueio) return { error: bloqueio };

  const supabase = createClient();
  const { data: convite, error } = await supabase
    .from("convites")
    .select("email, nome")
    .eq("id", conviteId)
    .is("aceito_em", null)
    .maybeSingle();

  if (error || !convite) {
    if (error) console.error("reenviarConvite:", error);
    return { error: erro("Convite não encontrado ou já usado.") };
  }

  const falha = await enviarEmailConvite({
    email: convite.email as string,
    nome: (convite.nome as string | null) ?? null,
    ...(await remetenteDoConvite()),
  });
  return { error: falha };
}

export async function cancelarConvite(conviteId: string): Promise<ActionResult> {
  const bloqueio = await semPermissaoDeGestor();
  if (bloqueio) return { error: bloqueio };

  const supabase = createClient();
  const { error } = await supabase.rpc("cancelar_convite", { p_convite: conviteId });

  if (error) {
    console.error("cancelarConvite:", error);
    return { error: mensagemErroEquipe(error, "Não foi possível cancelar o convite. Tente novamente.") };
  }

  revalidatePath("/configuracoes");
  return { error: null };
}

export async function atualizarAcessos(usuarioId: string, modulosPedidos: string[]): Promise<ActionResult> {
  const bloqueio = await semPermissaoDeGestor();
  if (bloqueio) return { error: bloqueio };

  const modulos = sanitizarModulos(modulosPedidos);
  if (modulos.length === 0) return { error: erro("Selecione pelo menos um módulo.") };

  const supabase = createClient();
  const { error } = await supabase.rpc("atualizar_acessos_membro", { p_usuario: usuarioId, p_modulos: modulos });

  if (error) {
    console.error("atualizarAcessos:", error);
    return { error: mensagemErroEquipe(error, "Não foi possível salvar os acessos. Tente novamente.") };
  }

  revalidatePath("/configuracoes");
  return { error: null };
}

export async function removerMembro(usuarioId: string): Promise<ActionResult> {
  const bloqueio = await semPermissaoDeGestor();
  if (bloqueio) return { error: bloqueio };

  const supabase = createClient();
  const { error } = await supabase.rpc("remover_membro", { p_usuario: usuarioId });

  if (error) {
    console.error("removerMembro:", error);
    return { error: mensagemErroEquipe(error, "Não foi possível remover o acesso. Tente novamente.") };
  }

  revalidatePath("/configuracoes");
  return { error: null };
}
