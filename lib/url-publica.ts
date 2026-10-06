/** Endereço oficial do site. */
export const URL_OFICIAL = "https://www.altheastrategy.com.br";

/** Base dos links que vão por e-mail (confirmação de cadastro, nova senha).
 *  Qualquer endereço da Vercel vira o domínio oficial: o de produção
 *  (althea-oficial.vercel.app) pra todo link apontar pro mesmo lugar, e o de
 *  uma versão específica (althea-oficial-<hash>-...vercel.app, o que a
 *  Vercel abre depois de um deploy) porque é protegido e só abre pra quem
 *  está logado na Vercel — o link caía numa tela de login da Vercel,
 *  principalmente no celular. Só roda no navegador. */
export function urlPublica(): string {
  const { hostname, origin } = window.location;
  if (hostname.endsWith(".vercel.app")) return URL_OFICIAL;
  return origin;
}
