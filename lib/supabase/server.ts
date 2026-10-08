import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { cookieDeSessao } from "./sessao";

export function createClient() {
  const cookieStore = cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, cookieDeSessao(options))
            );
          } catch {
            // set() chamado a partir de um Server Component — ignorado
            // porque o middleware já renova a sessão do usuário.
          }
        },
      },
    }
  );
}
