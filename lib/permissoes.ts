import { FUNCOES, hrefModulo, type ChaveFuncao, type ChaveModulo } from "./navegacao";

/** Perfis de acesso: o gestor (dono/admin da clínica, quem assina) vê tudo;
 *  cada funcionário vê só os módulos que o gestor liberou pra ele.
 *  Fonte única no app — o banco espelha a mesma regra (migration 022,
 *  `user_acessa`/`user_e_gestor`), então esconder no menu nunca é a única
 *  trava. */

export type Papel = "gestor" | "funcionario";

export interface Perfil {
  papel: Papel;
  /** null = sem restrição (o gestor sempre). Funcionário: módulos liberados. */
  modulos: ChaveModulo[] | null;
}

/** Plano, custos/taxas, convênios e equipe: só o gestor, nunca liberável. */
export const MODULOS_GESTOR: readonly ChaveModulo[] = ["custos", "convenios", "equipe", "plano"];

const TODOS_MODULOS: readonly ChaveModulo[] = FUNCOES.flatMap((f) => f.modulos.map((m) => m.chave));

/** Módulos que o gestor pode liberar pra um funcionário, na ordem do menu. */
export const MODULOS_LIBERAVEIS: readonly ChaveModulo[] = TODOS_MODULOS.filter(
  (chave) => !MODULOS_GESTOR.includes(chave)
);

/** Funções do menu que têm algo liberável, com os módulos liberáveis de cada
 *  uma — é o que a tela de Equipe mostra como caixinhas. */
export const GRUPOS_LIBERAVEIS: { funcao: ChaveFuncao; modulos: ChaveModulo[] }[] = FUNCOES.map((f) => ({
  funcao: f.chave,
  modulos: f.modulos.map((m) => m.chave).filter((chave) => MODULOS_LIBERAVEIS.includes(chave)),
})).filter((grupo) => grupo.modulos.length > 0);

export const PERFIL_GESTOR: Perfil = { papel: "gestor", modulos: null };

export function papelDoRole(role: string | null | undefined): Papel {
  return role === "owner" || role === "admin" ? "gestor" : "funcionario";
}

export function podeAcessar(perfil: Perfil, modulo: ChaveModulo): boolean {
  if (perfil.papel === "gestor") return true;
  if (MODULOS_GESTOR.includes(modulo)) return false;
  return perfil.modulos === null || perfil.modulos.includes(modulo);
}

export function podeAlgum(perfil: Perfil, modulos: readonly ChaveModulo[]): boolean {
  return modulos.some((modulo) => podeAcessar(perfil, modulo));
}

/** Lista vinda de fora (formulário, banco) reduzida a módulos liberáveis
 *  válidos, sem repetição e na ordem do menu. */
export function sanitizarModulos(lista: unknown): ChaveModulo[] {
  if (!Array.isArray(lista)) return [];
  const pedidos = new Set(lista.filter((item): item is string => typeof item === "string"));
  return MODULOS_LIBERAVEIS.filter((chave) => pedidos.has(chave));
}

/** Primeira tela que o perfil pode abrir, na ordem do menu (é pra onde vai
 *  quem tenta abrir um módulo sem acesso). null = nenhum módulo liberado. */
export function rotaInicial(perfil: Perfil): string | null {
  for (const funcao of FUNCOES) {
    const modulo = funcao.modulos.find((m) => podeAcessar(perfil, m.chave));
    if (modulo) return hrefModulo(modulo);
  }
  return null;
}
