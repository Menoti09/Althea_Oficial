"use client";

import { createContext, useContext, type ReactNode } from "react";
import { DEFAULT_LOCALE, type Locale } from "@/lib/i18n/config";
import { messages, type Messages } from "@/lib/i18n/messages";
import { traduzirErro } from "@/lib/i18n/erros";

const LocaleContext = createContext<Locale>(DEFAULT_LOCALE);

export function I18nProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;
}

export function useLocale(): Locale {
  return useContext(LocaleContext);
}

/** Textos do idioma atual. Os dois dicionários vão no bundle do cliente de
 *  propósito: alguns textos são funções (interpolação), que não passam de
 *  Server Component pra Client Component como prop. */
export function useT(): Messages {
  return messages[useLocale()];
}

/** Validações feitas no próprio formulário, mesmo dicionário das server actions. */
export function useTraduzErro(): (mensagemPt: string) => string {
  const locale = useLocale();
  return (mensagemPt) => traduzirErro(mensagemPt, locale);
}
