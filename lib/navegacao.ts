import {
  BarChart3,
  Handshake,
  LayoutDashboard,
  Settings,
  Sparkles,
  Stethoscope,
  Wallet,
  type LucideIcon,
} from "lucide-react";

/** Navegação da área logada: cada função do menu agrupa seus módulos.
 *  Um módulo é uma rota própria (`/tributario`) ou uma visão dentro da rota
 *  da função (`/financeiro?modulo=recebimentos`). O primeiro módulo de cada
 *  função é o padrão: a rota sem `?modulo=` cai nele. */

export type ChaveFuncao =
  | "dashboard"
  | "ia"
  | "financeiro"
  | "clinica"
  | "crm"
  | "relatorios"
  | "configuracoes";

export type ChaveModulo =
  | "visaoGeral"
  | "radar"
  | "consultoria"
  | "previsao"
  | "chat"
  | "lancamentos"
  | "recebimentos"
  | "tributario"
  | "notasFiscais"
  | "agenda"
  | "pacientes"
  | "procedimentos"
  | "clientes"
  | "margens"
  | "leads"
  | "resultados"
  | "categorias"
  | "plano"
  | "custos"
  | "convenios"
  | "equipe";

export interface Modulo {
  chave: ChaveModulo;
  /** Caminho da rota, sem query. */
  rota: string;
  /** Valor de `?modulo=`; ausente = módulo padrão da rota. */
  param?: string;
  /** Exclusivo do plano Profissional (mostra selo "PRO" fora dele). */
  pro?: boolean;
  /** Fica de fora do teste grátis: só com o Profissional pago (Marketing de
   *  relacionamento). Mostra o selo "PRO" também durante o teste. */
  semTeste?: boolean;
}

/** O que o plano atual libera, pra decidir o selo "PRO" no menu e nas abas. */
export interface AcessoPlano {
  planoProfissional: boolean;
  marketingLiberado: boolean;
}

/** true = módulo travado pelo plano atual (mostra o selo "PRO"). */
export function moduloTravado(modulo: Modulo, acesso: AcessoPlano): boolean {
  if (modulo.semTeste && !acesso.marketingLiberado) return true;
  return modulo.pro === true && !acesso.planoProfissional;
}

export interface Funcao {
  chave: ChaveFuncao;
  icon: LucideIcon;
  modulos: Modulo[];
}

export const FUNCOES: Funcao[] = [
  {
    chave: "dashboard",
    icon: LayoutDashboard,
    modulos: [{ chave: "visaoGeral", rota: "/dashboard" }],
  },
  {
    chave: "ia",
    icon: Sparkles,
    modulos: [
      { chave: "radar", rota: "/ia" },
      { chave: "consultoria", rota: "/ia", param: "consultoria" },
      { chave: "previsao", rota: "/ia", param: "previsao" },
      { chave: "chat", rota: "/ia", param: "chat", pro: true },
    ],
  },
  {
    chave: "financeiro",
    icon: Wallet,
    modulos: [
      { chave: "lancamentos", rota: "/financeiro" },
      { chave: "recebimentos", rota: "/financeiro", param: "recebimentos" },
      { chave: "tributario", rota: "/tributario", pro: true },
      { chave: "notasFiscais", rota: "/notas-fiscais", pro: true },
    ],
  },
  {
    chave: "clinica",
    icon: Stethoscope,
    modulos: [
      { chave: "agenda", rota: "/agenda" },
      { chave: "pacientes", rota: "/pacientes" },
      { chave: "procedimentos", rota: "/procedimentos" },
    ],
  },
  {
    // Marketing de relacionamento (a rota continua /crm).
    chave: "crm",
    icon: Handshake,
    modulos: [
      { chave: "clientes", rota: "/crm", pro: true, semTeste: true },
      { chave: "margens", rota: "/crm", param: "margens", pro: true, semTeste: true },
      { chave: "leads", rota: "/crm", param: "leads", pro: true, semTeste: true },
    ],
  },
  {
    chave: "relatorios",
    icon: BarChart3,
    modulos: [
      { chave: "resultados", rota: "/relatorios" },
      { chave: "categorias", rota: "/relatorios", param: "categorias" },
    ],
  },
  {
    chave: "configuracoes",
    icon: Settings,
    modulos: [
      { chave: "custos", rota: "/configuracoes" },
      { chave: "convenios", rota: "/configuracoes", param: "convenios" },
      { chave: "equipe", rota: "/configuracoes", param: "equipe" },
      { chave: "plano", rota: "/configuracoes", param: "plano" },
    ],
  },
];

export function hrefModulo(modulo: Modulo): string {
  return modulo.param ? `${modulo.rota}?modulo=${modulo.param}` : modulo.rota;
}

function rotaCasa(pathname: string, rota: string): boolean {
  return pathname === rota || pathname.startsWith(`${rota}/`);
}

/** Função e módulo ativos a partir do caminho e do `?modulo=` atuais. */
export function localizar(
  pathname: string,
  moduloParam: string | null
): { funcao: Funcao; modulo: Modulo } | null {
  for (const funcao of FUNCOES) {
    const daRota = funcao.modulos.filter((m) => rotaCasa(pathname, m.rota));
    if (daRota.length === 0) continue;
    const modulo =
      daRota.find((m) => m.param && m.param === moduloParam) ??
      daRota.find((m) => !m.param) ??
      daRota[0];
    return { funcao, modulo };
  }
  return null;
}

/** Lê `?modulo=` numa página de servidor, devolvendo o param válido para a
 *  rota (ou `null` = módulo padrão). */
export function moduloDaPagina(
  rota: string,
  valor: string | string[] | undefined
): string | null {
  const bruto = Array.isArray(valor) ? valor[0] : valor;
  if (!bruto) return null;
  const existe = FUNCOES.some((f) => f.modulos.some((m) => m.rota === rota && m.param === bruto));
  return existe ? bruto : null;
}

/** Monta um link preservando o módulo atual (ex.: filtros de mês/período). */
export function comModulo(pathname: string, moduloParam: string | null, extra: Record<string, string>): string {
  const params = new URLSearchParams();
  if (moduloParam) params.set("modulo", moduloParam);
  for (const [chave, valor] of Object.entries(extra)) params.set(chave, valor);
  const query = params.toString();
  return query ? `${pathname}?${query}` : pathname;
}
