import { cache } from "react";
import { cookies } from "next/headers";
import { LOCALE_COOKIE, parseLocale, type Locale } from "./config";
import { messages, type Messages } from "./messages";
import { traduzirErro } from "./erros";

export const getLocale = cache((): Locale => parseLocale(cookies().get(LOCALE_COOKIE)?.value));

export function getMessages(): Messages {
  return messages[getLocale()];
}

/** Mensagem de erro de server action no idioma do usuário (ver lib/i18n/erros.ts). */
export function erro(mensagemPt: string): string {
  return traduzirErro(mensagemPt, getLocale());
}
