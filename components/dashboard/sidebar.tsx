"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  BarChart3,
  Calendar,
  Handshake,
  Landmark,
  LayoutDashboard,
  LogOut,
  Receipt,
  Settings,
  Sparkles,
  Stethoscope,
  Users,
  Wallet,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, pro: false },
  { href: "/ia", label: "IA", icon: Sparkles, pro: false },
  { href: "/financeiro", label: "Financeiro", icon: Wallet, pro: false },
  { href: "/tributario", label: "Tributário", icon: Landmark, pro: true },
  { href: "/notas-fiscais", label: "Notas Fiscais", icon: Receipt, pro: true },
  { href: "/agenda", label: "Agenda", icon: Calendar, pro: false },
  { href: "/pacientes", label: "Pacientes", icon: Users, pro: false },
  { href: "/procedimentos", label: "Procedimentos", icon: Stethoscope, pro: false },
  { href: "/crm", label: "CRM", icon: Handshake, pro: true },
  { href: "/relatorios", label: "Relatórios", icon: BarChart3, pro: false },
  { href: "/configuracoes", label: "Configurações", icon: Settings, pro: false },
] as const;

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

export function Sidebar({ planoProfissional, emTrial, trialTerminaEm }: SidebarProps) {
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
    <aside className="fixed left-0 top-0 z-20 flex h-screen w-[248px] flex-col bg-navy px-3.5 py-5">
      <div className="flex items-center gap-2.5 px-2.5 pb-6">
        {/* eslint-disable-next-line @next/next/no-img-element -- marca fixa em sidebar, otimizacao de LCP nao se aplica */}
        <img src="/logo-white.png" alt="" className="h-[22px] w-auto" />
        <span className="text-[16px] font-extrabold tracking-tight text-white">Althea</span>
      </div>

      <nav className="flex flex-1 flex-col gap-0.5">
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
              <span className="flex-1">{item.label}</span>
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
          className="mb-3.5 flex items-center justify-between rounded-[9px] bg-white/5 px-3 py-2 text-[12px] font-medium text-white/70 transition-colors hover:bg-white/10 hover:text-white"
        >
          <span>Teste grátis</span>
          <span className="font-bold text-amber">
            {dias !== null ? `${dias}d restantes` : ""}
          </span>
        </Link>
      )}

      <div className="border-t border-white/10 pt-3.5">
        <button
          onClick={handleSignOut}
          disabled={isSigningOut}
          className="flex w-full items-center gap-[11px] rounded-[9px] px-3 py-2 text-[13.5px] font-semibold text-white/70 transition-colors hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
        >
          <LogOut className="h-[17px] w-[17px]" strokeWidth={2} />
          {isSigningOut ? "Saindo..." : "Sair"}
        </button>
      </div>
    </aside>
  );
}
