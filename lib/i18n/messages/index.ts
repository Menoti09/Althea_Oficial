import type { Locale } from "../config";
import { site } from "./site";
import { planos } from "./planos";

export const messages = {
  pt: {
    site: site.pt,
    planos: planos.pt,
  },
  en: {
    site: site.en,
    planos: planos.en,
  },
} satisfies Record<Locale, unknown>;

export type Messages = (typeof messages)["pt"];
