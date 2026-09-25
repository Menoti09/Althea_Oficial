import type { Locale } from "../config";
import { site } from "./site";
import { planos } from "./planos";
import { auth } from "./auth";
import { shell } from "./shell";
import { dashboard } from "./dashboard";
import { pacientes } from "./pacientes";
import { agenda } from "./agenda";

export const messages = {
  pt: {
    site: site.pt,
    planos: planos.pt,
    auth: auth.pt,
    shell: shell.pt,
    dashboard: dashboard.pt,
    pacientes: pacientes.pt,
    agenda: agenda.pt,
  },
  en: {
    site: site.en,
    planos: planos.en,
    auth: auth.en,
    shell: shell.en,
    dashboard: dashboard.en,
    pacientes: pacientes.en,
    agenda: agenda.en,
  },
} satisfies Record<Locale, unknown>;

export type Messages = (typeof messages)["pt"];
