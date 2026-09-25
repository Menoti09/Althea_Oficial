"use client";

import { useRouter } from "next/navigation";
import { LOCALE_COOKIE, LOCALES, type Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";
import { useLocale } from "./i18n-provider";

const ROTULO: Record<Locale, string> = { pt: "PT", en: "EN" };

export function LanguageSwitcher({ tom = "claro" }: { tom?: "claro" | "escuro" }) {
  const router = useRouter();
  const atual = useLocale();

  function trocar(locale: Locale) {
    if (locale === atual) return;
    document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`;
    router.refresh();
  }

  return (
    <div
      role="group"
      aria-label="Idioma / Language"
      className={cn(
        // "!" porque o reset do site (.siteRoot * { padding: 0 }) ganha de utilitário simples.
        "inline-flex shrink-0 rounded-full !p-0.5 text-[11px] font-bold",
        tom === "escuro" ? "bg-white/10" : "bg-neutral-100"
      )}
    >
      {LOCALES.map((locale) => {
        const ativo = locale === atual;
        return (
          <button
            key={locale}
            type="button"
            onClick={() => trocar(locale)}
            aria-pressed={ativo}
            className={cn(
              "rounded-full !px-2.5 !py-1 transition-colors",
              ativo
                ? tom === "escuro"
                  ? "bg-white text-navy"
                  : "bg-white text-navy shadow-sm"
                : tom === "escuro"
                  ? "text-white/60 hover:text-white"
                  : "text-neutral-500 hover:text-navy"
            )}
          >
            {ROTULO[locale]}
          </button>
        );
      })}
    </div>
  );
}
