import type { CookieOptions } from "@supabase/ssr";

/**
 * O @supabase/ssr grava o login com validade de 400 dias: fechava o
 * navegador, abria no dia seguinte e já estava dentro. Decisão do Enzo
 * (2026-10-07): o login vale só enquanto o navegador estiver aberto —
 * sempre passa pela tela de login (o navegador ainda pode preencher a senha
 * salva). Sem maxAge/expires o cookie vira "de sessão". maxAge 0 é remoção
 * (logout) e continua como veio.
 */
export function cookieDeSessao(options: CookieOptions = {}): CookieOptions {
  if (options.maxAge === 0) return options;
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- descartados de propósito
  const { maxAge, expires, ...resto } = options;
  return resto;
}
