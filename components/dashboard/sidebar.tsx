"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  BarChart3,
  Calendar,
  Handshake,
  Landmark,
  LayoutDashboard,
  LogOut,
  Menu,
  Receipt,
  Settings,
  Sparkles,
  Stethoscope,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { useT } from "@/components/i18n/i18n-provider";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { ThemeToggle } from "@/components/theme/theme-toggle";

const NAV_ITEMS = [
  { href: "/dashboard", chave: "dashboard", icon: LayoutDashboard, pro: false },
  { href: "/ia", chave: "ia", icon: Sparkles, pro: false },
  { href: "/financeiro", chave: "financeiro", icon: Wallet, pro: false },
  { href: "/tributario", chave: "tributario", icon: Landmark, pro: true },
  { href: "/notas-fiscais", chave: "notasFiscais", icon: Receipt, pro: true },
  { href: "/agenda", chave: "agenda", icon: Calendar, pro: false },
  { href: "/pacientes", chave: "pacientes", icon: Users, pro: false },
  { href: "/procedimentos", chave: "procedimentos", icon: Stethoscope, pro: false },
  { href: "/crm", chave: "crm", icon: Handshake, pro: true },
  { href: "/relatorios", chave: "relatorios", icon: BarChart3, pro: false },
  { href: "/configuracoes", chave: "configuracoes", icon: Settings, pro: false },
] as const;

const BOTTOM_NAV_HREFS = ["/dashboard", "/agenda", "/pacientes", "/financeiro"] as const;

interface SidebarProps {
  /** true = plano Profissional (ou ainda em trial) — mostra o selo "PRO"
   *  nos módulos exclusivos quando for false. */
  planoProfissional: boolean;
  emTrial: boolean;
  trialTerminaEm: string | null;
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
      <img src="/logo-white.png" alt="" className="h-[22px] w-auto" />
      <span className="text-[16px] font-extrabold tracking-tight text-white">Althea</span>
    </div>
  );
}

function NavConteudo({ planoProfissional, emTrial, trialTerminaEm }: SidebarProps) {
  const t = useT().shell.nav;
  const pathname = usePathname();
  const router = useRouter();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const dias = diasRestantes(trialTerminaEm);

  async function handleSignOut() {
    setIsSigningOut(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <>
      <nav className="flex flex-1 flex-col gap-0.5 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const isActive = pathname.startsWith(item.href);
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-[11px] rounded-[9px] px-3 py-2 text-[13.5px] font-semibold text-white/70 transition-colors hover:bg-white/10 hover:text-white",
                isActive && "bg-green-dark text-white"
              )}
            >
              <Icon className="h-[17px] w-[17px]" strokeWidth={2} />
              <span className="flex-1">{t[item.chave]}</span>
              {item.pro && !planoProfissional && (
                <span className="rounded bg-amber/20 px-1.5 py-0.5 text-[9px] font-bold tracking-wide text-amber">
                  PRO
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {emTrial && (
        <Link
          href="/configuracoes"
          className="mb-3.5 mt-3 flex items-center justify-between rounded-[9px] bg-white/5 px-3 py-2 text-[12px] font-medium text-white/70 transition-colors hover:bg-white/10 hover:text-white"
        >
          <span>{t.testeGratis}</span>
          <span className="font-bold text-amber">
            {dias !== null ? t.diasRestantes(dias) : ""}
          </span>
        </Link>
      )}

      <div className="mb-3 hidden items-center gap-2 px-3 md:flex">
        <ThemeToggle tom="escuro" />
        <LanguageSwitcher tom="escuro" />
      </div>

      <div className="border-t border-white/10 pt-3.5">
        <button
          onClick={handleSignOut}
          disabled={isSigningOut}
          className="flex w-full items-center gap-[11px] rounded-[9px] px-3 py-2 text-[13.5px] font-semibold text-white/70 transition-colors hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
        >
          <LogOut className="h-[17px] w-[17px]" strokeWidth={2} />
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

  useEffect(() => {
    setMenuAberto(false);
  }, [pathname]);

  const bottomItems = BOTTOM_NAV_HREFS.map(
    (href) => NAV_ITEMS.find((item) => item.href === href)!
  );

  return (
    <>
      {/* Desktop */}
      <aside className="fixed left-0 top-0 z-20 hidden h-screen w-[248px] flex-col bg-navy px-3.5 py-5 md:flex">
        <div className="px-2.5 pb-6">
          <Marca />
        </div>
        <NavConteudo {...props} />
      </aside>

      {/* Mobile: barra do topo */}
      <header className="fixed inset-x-0 top-0 z-30 flex h-14 items-center justify-between bg-navy px-4 md:hidden">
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
            className="absolute inset-0 bg-black/40"
            onClick={() => setMenuAberto(false)}
            aria-hidden="true"
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label={t.menu}
            className="absolute inset-y-0 left-0 flex w-[272px] max-w-[85vw] flex-col bg-navy px-3.5 py-4"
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
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-neutral-200 bg-card pb-[env(safe-area-inset-bottom)] md:hidden"
        aria-label={t.navegacao}
      >
        {bottomItems.map((item) => {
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
