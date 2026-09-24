import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Rota de callback pra onde o Supabase manda o usuário depois de clicar no
 * link do e-mail (confirmação de cadastro OU recuperação de senha) — troca
 * o `code` da URL por uma sessão de verdade. `next` decide pra onde ir
 * depois: `/onboarding` (padrão, confirmação de cadastro) ou
 * `/redefinir-senha` (recuperação, veja app/(auth)/esqueci-senha).
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/onboarding";

  if (code) {
    const supabase = createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
    console.error("auth/callback: falha ao trocar code por sessao", error);
  }

  return NextResponse.redirect(`${origin}/login?erro=link_invalido`);
}
