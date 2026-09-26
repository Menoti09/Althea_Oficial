/** Endereço de produção na Vercel. */
const HOST_PRODUCAO_VERCEL = "althea-oficial.vercel.app";

/** Base dos links que vão por e-mail (confirmação de cadastro, nova senha).
 *  Nunca o endereço de uma versão específica (althea-oficial-<hash>-...
 *  .vercel.app, o que a Vercel abre depois de um deploy): esses são
 *  protegidos e só abrem pra quem está logado na Vercel — o link caía numa
 *  tela de login da Vercel, principalmente no celular. Só roda no navegador. */
export function urlPublica(): string {
  const { hostname, origin } = window.location;
  if (hostname.endsWith(".vercel.app") && hostname !== HOST_PRODUCAO_VERCEL) {
    return `https://${HOST_PRODUCAO_VERCEL}`;
  }
  return origin;
}
