"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { semPermissaoDeGestor } from "@/lib/auth/permissoes";
import { mensagemErroEquipe } from "@/lib/equipe/erros-rpc";
import { erro } from "@/lib/i18n/server";
import { sanitizarModulos } from "@/lib/permissoes";

interface ActionResult {
  error: string | null;
}

/** Gestão da equipe: tudo passa pelas RPCs da migration 022, que conferem
 *  de novo no banco se quem chama é o gestor. */

export async function convidarFuncionario(input: {
  email: string;
  nome: string;
  modulos: string[];
}): Promise<ActionResult> {
  const bloqueio = await semPermissaoDeGestor();
  if (bloqueio) return { error: bloqueio };

  const email = input.email.trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: erro("Informe um e-mail válido.") };
  const modulos = sanitizarModulos(input.modulos);
  if (modulos.length === 0) return { error: erro("Selecione pelo menos um módulo.") };

  const supabase = createClient();
  const { error } = await supabase.rpc("criar_convite", {
    p_email: email,
    p_nome: input.nome.trim() || null,
    p_modulos: modulos,
  });

  if (error) {
    console.error("convidarFuncionario:", error);
    return { error: mensagemErroEquipe(error, "Não foi possível criar o convite. Tente novamente.") };
  }

  revalidatePath("/configuracoes");
  return { error: null };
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
