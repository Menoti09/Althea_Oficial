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
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/ia", label: "IA", icon: Sparkles },
  { href: "/financeiro", label: "Financeiro", icon: Wallet },
  { href: "/tributario", label: "Tributário", icon: Landmark },
  { href: "/notas-fiscais", label: "Notas Fiscais", icon: Receipt },
  { href: "/agenda", label: "Agenda", icon: Calendar },
  { href: "/pacientes", label: "Pacientes", icon: Users },
  { href: "/procedimentos", label: "Procedimentos", icon: Stethoscope },
  { href: "/crm", label: "CRM", icon: Handshake },
  { href: "/relatorios", label: "Relatórios", icon: BarChart3 },
  { href: "/configuracoes", label: "Configurações", icon: Settings },
] as const;

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [isSigningOut, setIsSigningOut] = useState(false);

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
              {item.label}
            </Link>
          );
        })}
      </nav>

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
