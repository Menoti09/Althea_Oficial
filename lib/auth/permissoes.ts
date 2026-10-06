import { redirect } from "next/navigation";
import { getPerfil } from "@/lib/auth/get-clinica";
import { podeAlgum, rotaInicial, type Perfil } from "@/lib/permissoes";
import type { ChaveModulo } from "@/lib/navegacao";
import { erro } from "@/lib/i18n/server";

/** Trava de página: quem não tem nenhum dos módulos vai pra primeira tela
 *  que pode abrir (ou pra /sem-acesso, se não tiver nenhuma). Cada página
 *  chama com o módulo que ela está mostrando — o layout não serve pra isso,
 *  porque não roda de novo quando se navega entre páginas. */
export async function exigirModulo(...modulos: ChaveModulo[]): Promise<Perfil> {
  const perfil = await getPerfil();
  if (podeAlgum(perfil, modulos)) return perfil;
  redirect(rotaInicial(perfil) ?? "/sem-acesso");
}

/** Mensagem de erro (no idioma do usuário) se o perfil não tem nenhum dos
 *  módulos; null se pode. Pra server actions e rotas de API — o banco
 *  também recusa (migration 022), isso só devolve um erro legível antes. */
export async function semPermissao(...modulos: ChaveModulo[]): Promise<string | null> {
  let perfil: Perfil;
  try {
    perfil = await getPerfil();
  } catch {
    return erro("Sessão expirada. Faça login novamente.");
  }
  return podeAlgum(perfil, modulos) ? null : erro("Seu perfil não tem acesso a esta ação.");
}

/** Mesma ideia de semPermissao, só pro gestor (plano, custos, convênios,
 *  equipe). */
export async function semPermissaoDeGestor(): Promise<string | null> {
  let perfil: Perfil;
  try {
    perfil = await getPerfil();
  } catch {
    return erro("Sessão expirada. Faça login novamente.");
  }
  return perfil.papel === "gestor" ? null : erro("Só o gestor da clínica pode fazer isso.");
}
