import type { Locale } from "../config";
import { site } from "./site";
import { planos } from "./planos";
import { auth } from "./auth";

export const messages = {
  pt: {
    site: site.pt,
    planos: planos.pt,
    auth: auth.pt,
  },
  en: {
    site: site.en,
    planos: planos.en,
    auth: auth.en,
  },
} satisfies Record<Locale, unknown>;

export type Messages = (typeof messages)["pt"];
