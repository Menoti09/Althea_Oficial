export const LOCALES = ["pt", "en"] as const;
export type Locale = (typeof LOCALES)[number];

export const LOCALE_COOKIE = "althea_lang";
export const DEFAULT_LOCALE: Locale = "pt";

export function parseLocale(value: string | undefined | null): Locale {
  return value === "en" ? "en" : DEFAULT_LOCALE;
}

export const HTML_LANG: Record<Locale, string> = { pt: "pt-BR", en: "en" };
