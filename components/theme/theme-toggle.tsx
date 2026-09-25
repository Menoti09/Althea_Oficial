"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { Moon, Sun } from "lucide-react";
import { TEMA_COOKIE, type Tema } from "@/lib/theme";
import { useLocale } from "@/components/i18n/i18n-provider";
import { cn } from "@/lib/utils";

const TemaContext = createContext<{ tema: Tema; setTema: (tema: Tema) => void }>({
  tema: "claro",
  setTema: () => {},
});

/** O servidor já manda o <html> com a classe certa (cookie), então não há
 *  flash; aqui só se guarda o estado pra alternar sem recarregar. */
export function ThemeProvider({ temaInicial, children }: { temaInicial: Tema; children: ReactNode }) {
  const [tema, setTemaState] = useState<Tema>(temaInicial);

  function setTema(novo: Tema) {
    setTemaState(novo);
    document.documentElement.classList.toggle("dark", novo === "escuro");
    document.cookie = `${TEMA_COOKIE}=${novo}; path=/; max-age=31536000; samesite=lax`;
  }

  return <TemaContext.Provider value={{ tema, setTema }}>{children}</TemaContext.Provider>;
}

const ROTULO = {
  pt: { claro: "Ativar modo escuro", escuro: "Ativar modo claro" },
  en: { claro: "Switch to dark mode", escuro: "Switch to light mode" },
};

export function ThemeToggle({ tom = "claro" }: { tom?: "claro" | "escuro" }) {
  const { tema, setTema } = useContext(TemaContext);
  const locale = useLocale();
  const escuro = tema === "escuro";

  return (
    <button
      type="button"
      onClick={() => setTema(escuro ? "claro" : "escuro")}
      aria-label={ROTULO[locale][tema]}
      title={ROTULO[locale][tema]}
      className={cn(
        // "!" pelo mesmo motivo do seletor de idioma: o reset do site zera padding.
        "inline-flex shrink-0 items-center justify-center rounded-full !p-1.5 transition-colors",
        tom === "escuro"
          ? "bg-white/10 text-white/80 hover:bg-white/20 hover:text-white"
          : "bg-neutral-100 text-neutral-500 hover:text-ink"
      )}
    >
      {escuro ? <Sun className="h-3.5 w-3.5" strokeWidth={2.2} /> : <Moon className="h-3.5 w-3.5" strokeWidth={2.2} />}
    </button>
  );
}
