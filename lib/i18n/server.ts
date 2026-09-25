import { cache } from "react";
import { cookies } from "next/headers";
import { LOCALE_COOKIE, parseLocale, type Locale } from "./config";
import { messages, type Messages } from "./messages";

export const getLocale = cache((): Locale => parseLocale(cookies().get(LOCALE_COOKIE)?.value));

export function getMessages(): Messages {
  return messages[getLocale()];
}
