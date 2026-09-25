export type Tema = "claro" | "escuro";

export const TEMA_COOKIE = "althea_tema";

export function parseTema(value: string | undefined | null): Tema {
  return value === "escuro" ? "escuro" : "claro";
}
