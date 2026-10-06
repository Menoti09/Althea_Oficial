import { NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

/**
 * Rota de callback pra onde o link do e-mail leva (confirmação de cadastro OU
 * recuperação de senha). `next` decide pra onde ir depois: `/onboarding`
 * (padrão, confirmação de cadastro) ou `/redefinir-senha` (recuperação).
 *
 * Dois formatos de link:
 * - `token_hash` + `type` (template de e-mail do Supabase apontando pra cá):
 *   abre a sessão em qualquer aparelho — é o que faz o link funcionar no
 *   celular mesmo com o cadastro feito no computador.
 * - `code` (link padrão do Supabase, PKCE): só abre a sessão no MESMO
 *   navegador do cadastro. Em outro aparelho o Supabase já confirmou o
 *   e-mail antes de mandar pra cá, então a pessoa vai pro login com aviso
 *   em vez de cair num erro.
 */

const TIPOS_OTP: readonly string[] = ["email", "signup", "recovery", "invite", "magiclink", "email_change"];

function destinoSeguro(next: string | null): string {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/onboarding";
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const tokenHash = searchParams.get("token_hash");
  const tipo = searchParams.get("type");
  const recuperacao = tipo === "recovery" || searchParams.get("next") === "/redefinir-senha";
  const next = recuperacao ? "/redefinir-senha" : destinoSeguro(searchParams.get("next"));
  // Link de convite vencido: a pessoa não tem senha ainda, então a saída é o
  // gestor reenviar (o aviso no login diz isso).
  const falhaLink = recuperacao
    ? "/esqueci-senha?erro=link_expirado"
    : next === "/convite"
      ? "/login?erro=convite_expirado"
      : "/login?erro=link_expirado";

  const supabase = createClient();

  if (tokenHash && tipo && TIPOS_OTP.includes(tipo)) {
    const { error } = await supabase.auth.verifyOtp({ type: tipo as EmailOtpType, token_hash: tokenHash });
    if (!error) return NextResponse.redirect(`${origin}${next}`);
    console.error("auth/callback: falha ao verificar token_hash", error);
    return NextResponse.redirect(`${origin}${falhaLink}`);
  }

  const code = searchParams.get("code");
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}${next}`);
    console.error("auth/callback: falha ao trocar code por sessao", error);
    return NextResponse.redirect(
      `${origin}${
        recuperacao ? "/esqueci-senha?erro=outro_aparelho" : next === "/convite" ? falhaLink : "/login?confirmado=1"
      }`
    );
  }

  // Sem code nem token: o Supabase recusou o link (expirado ou já usado).
  return NextResponse.redirect(`${origin}${falhaLink}`);
}
