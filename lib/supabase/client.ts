import { createBrowserClient, parseCookieHeader, serializeCookieHeader } from "@supabase/ssr";
import { cookieDeSessao } from "./sessao";

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      // Mesmo cookie do padrão, só que de sessão (ver lib/supabase/sessao.ts):
      // o login feito no navegador também some quando ele é fechado.
      cookies: {
        getAll() {
          return parseCookieHeader(document.cookie).map(({ name, value }) => ({ name, value: value ?? "" }));
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            document.cookie = serializeCookieHeader(name, value, cookieDeSessao(options));
          });
        },
      },
    }
  );
}
