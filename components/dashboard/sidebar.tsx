"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Calendar, ChevronDown, LayoutDashboard, LogOut, Menu, Users, Wallet, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { useT } from "@/components/i18n/i18n-provider";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { FUNCOES, hrefModulo, localizar, moduloTravado, type Funcao } from "@/lib/navegacao";
import { podeAcessar, type Perfil } from "@/lib/permissoes";

const BOTTOM_NAV = [
  { href: "/dashboard", chave: "dashboard", modulo: "visaoGeral", icon: LayoutDashboard },
  { href: "/agenda", chave: "agenda", modulo: "agenda", icon: Calendar },
  { href: "/pacientes", chave: "pacientes", modulo: "pacientes", icon: Users },
  { href: "/financeiro", chave: "financeiro", modulo: "lancamentos", icon: Wallet },
] as const;

interface SidebarProps {
  /** true = plano Profissional (ou ainda em trial). Quando false, mostra o
   *  selo "PRO" nos módulos exclusivos. */
  planoProfissional: boolean;
  /** true = Profissional pago. O teste grátis não libera o Marketing de
   *  relacionamento: ele mantém o selo "PRO" até a assinatura. */
  marketingLiberado: boolean;
  emTrial: boolean;
  trialTerminaEm: string | null;
  /** Funcionário só vê no menu os módulos que o gestor liberou. */
  perfil: Perfil;
}

/** Menu com só os módulos que o perfil pode abrir (função sem nenhum some). */
function funcoesDoPerfil(perfil: Perfil): Funcao[] {
  return FUNCOES.map((funcao) => ({
    ...funcao,
    modulos: funcao.modulos.filter((modulo) => podeAcessar(perfil, modulo.chave)),
  })).filter((funcao) => funcao.modulos.length > 0);
}

function diasRestantes(trialTerminaEm: string | null): number | null {
  if (!trialTerminaEm) return null;
  const ms = new Date(trialTerminaEm).getTime() - Date.now();
  return Math.max(0, Math.ceil(ms / (1000 * 60 * 60 * 24)));
}

function Marca() {
  return (
    <div className="flex items-center gap-2.5">
      {/* eslint-disable-next-line @next/next/no-img-element -- marca fixa, otimizacao de LCP nao se aplica */}
      <img src="/logo-white.png" alt="" className="h-[24px] w-auto" />
      <span className="text-[17px] font-extrabold tracking-tight text-white">Althea</span>
    </div>
  );
}

function SeloPro() {
  return (
    <span className="rounded bg-amber/20 px-1.5 py-0.5 text-[9px] font-bold tracking-wide text-amber">
      PRO
    </span>
  );
}

function NavConteudo({ planoProfissional, marketingLiberado, emTrial, trialTerminaEm, perfil }: SidebarProps) {
  const t = useT().shell.nav;
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const dias = diasRestantes(trialTerminaEm);
  const atual = localizar(pathname, searchParams.get("modulo"));
  const gestor = perfil.papel === "gestor";

  async function handleSignOut() {
    setIsSigningOut(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <>
      <nav className="flex flex-1 flex-col gap-1 overflow-y-auto pr-0.5">
        {funcoesDoPerfil(perfil).map((funcao) => {
          const ativa = atual?.funcao.chave === funcao.chave;
          const Icon = funcao.icon;
          const varios = funcao.modulos.length > 1;
          const acesso = { planoProfissional, marketingLiberado };
          const travada = funcao.modulos.every((m) => moduloTravado(m, acesso));

          return (
            <div key={funcao.chave}>
              <Link
                href={hrefModulo(funcao.modulos[0])}
                aria-current={ativa && !varios ? "page" : undefined}
                className={cn(
                  "flex items-center gap-[11px] rounded-xl px-3 py-2.5 text-[14px] font-semibold text-white/70 transition-colors hover:bg-white/10 hover:text-white",
                  ativa && !varios && "nav-ativo hover:bg-transparent",
                  ativa && varios && "bg-white/[0.09] text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.08)]"
                )}
              >
                <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={2} />
                <span className="flex-1 leading-tight">{t.funcoes[funcao.chave]}</span>
                {travada && <SeloPro />}
                {varios && (
                  <ChevronDown
                    className={cn("h-4 w-4 text-white/40 transition-transform", ativa ? "rotate-0" : "-rotate-90")}
                    strokeWidth={2.2}
                  />
                )}
              </Link>

              {ativa && varios && (
                <ul className="mb-1 ml-[21px] mt-1 flex flex-col gap-0.5 border-l border-white/15 pl-2.5">
                  {funcao.modulos.map((modulo) => {
                    const moduloAtivo = atual?.modulo === modulo;
                    return (
                      <li key={modulo.chave}>
                        <Link
                          href={hrefModulo(modulo)}
                          aria-current={moduloAtivo ? "page" : undefined}
                          className={cn(
                            "flex items-center gap-2 rounded-lg px-2.5 py-[7px] text-[13px] font-semibold text-white/60 transition-colors hover:bg-white/10 hover:text-white",
                            moduloAtivo && "nav-ativo hover:bg-transparent"
                          )}
                        >
                          <span className="flex-1">{t.modulos[modulo.chave]}</span>
                          {moduloTravado(modulo, acesso) && <SeloPro />}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </nav>

      {!gestor && (
        <p className="mb-1 mt-3 px-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-white/40">
          {t.perfilFuncionario}
        </p>
      )}

      {emTrial && gestor && (
        <Link
          href="/configuracoes?modulo=plano"
          className="mb-3 mt-3 flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.06] px-3 py-2 text-[12px] font-medium text-white/70 transition-colors hover:bg-white/10 hover:text-white"
        >
          <span>{t.testeGratis}</span>
          <span className="font-bold text-amber">
            {dias !== null ? t.diasRestantes(dias) : ""}
          </span>
        </Link>
      )}

      <div className="mb-3 hidden px-1 md:block">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.07] p-1 shadow-[inset_0_1px_0_rgb(255_255_255/0.08)] backdrop-blur">
          <ThemeToggle tom="escuro" />
          <LanguageSwitcher tom="escuro" />
        </div>
      </div>

      <div className="border-t border-white/10 pt-3">
        <button
          onClick={handleSignOut}
          disabled={isSigningOut}
          className="flex w-full items-center gap-[11px] rounded-xl px-3 py-2.5 text-[14px] font-semibold text-white/70 transition-colors hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
        >
          <LogOut className="h-[18px] w-[18px]" strokeWidth={2} />
          {isSigningOut ? t.saindo : t.sair}
        </button>
      </div>
    </>
  );
}

export function Sidebar(props: SidebarProps) {
  const t = useT().shell.nav;
  const pathname = usePathname();
  const [menuAberto, setMenuAberto] = useState(false);
  const atalhos = BOTTOM_NAV.filter((item) => podeAcessar(props.perfil, item.modulo));

  useEffect(() => {
    setMenuAberto(false);
  }, [pathname]);

  return (
    <>
      {/* Desktop */}
      <aside className="glass-sidebar fixed left-0 top-0 z-20 hidden h-screen w-[248px] flex-col px-3.5 py-5 md:flex">
        <div className="px-2.5 pb-6">
          <Marca />
        </div>
        <NavConteudo {...props} />
      </aside>

      {/* Mobile: barra do topo */}
      <header className="glass-sidebar fixed inset-x-0 top-0 z-30 flex h-14 items-center justify-between px-4 md:hidden">
        <Marca />
        <div className="flex items-center gap-2">
          <ThemeToggle tom="escuro" />
          <LanguageSwitcher tom="escuro" />
          <button
            type="button"
            onClick={() => setMenuAberto(true)}
            className="rounded-lg p-2 text-white/80 hover:bg-white/10 hover:text-white"
            aria-label={t.abrirMenu}
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Mobile: gaveta com o menu completo */}
      {menuAberto && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="absolute inset-0 bg-black/45 backdrop-blur-sm"
            onClick={() => setMenuAberto(false)}
            aria-hidden="true"
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label={t.menu}
            className="glass-sidebar absolute inset-y-0 left-0 flex w-[272px] max-w-[85vw] flex-col px-3.5 py-4"
          >
            <div className="flex items-center justify-between px-2.5 pb-5">
              <Marca />
              <button
                type="button"
                onClick={() => setMenuAberto(false)}
                className="rounded-lg p-2 text-white/80 hover:bg-white/10 hover:text-white"
                aria-label={t.fecharMenu}
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <NavConteudo {...props} />
          </aside>
        </div>
      )}

      {/* Mobile: navegação inferior */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 grid border-t border-neutral-200 bg-card/80 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden"
        style={{ gridTemplateColumns: `repeat(${atalhos.length + 1}, minmax(0, 1fr))` }}
        aria-label={t.navegacao}
      >
        {atalhos.map((item) => {
          const Icon = item.icon;
          const isActive = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center gap-0.5 py-2 text-[10.5px] font-semibold",
                isActive ? "text-green-ink" : "text-neutral-500"
              )}
            >
              <Icon className="h-5 w-5" strokeWidth={2} />
              {t[item.chave]}
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setMenuAberto(true)}
          className="flex flex-col items-center gap-0.5 py-2 text-[10.5px] font-semibold text-neutral-500"
        >
          <Menu className="h-5 w-5" strokeWidth={2} />
          {t.mais}
        </button>
      </nav>
    </>
  );
}
