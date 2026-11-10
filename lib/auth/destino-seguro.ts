/**
 * Só aceita caminho interno do próprio site. Qualquer outra coisa (URL
 * absoluta, `//host`, `/\host`, `javascript:`, caracteres de controle) cai no
 * destino padrão — senão `?redirectTo=https://site-falso.com` vira phishing
 * depois do login.
 */
export function destinoSeguro(destino: string | null | undefined, padrao = "/dashboard"): string {
  if (!destino) return padrao;
  if (!destino.startsWith("/")) return padrao;
  // "//host" e "/\host" são tratados como URL externa pelos navegadores.
  if (destino.startsWith("//") || destino.startsWith("/\\")) return padrao;
  // Quebra de linha, tab e outros caracteres de controle.
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f\\]/.test(destino)) return padrao;
  return destino;
}
