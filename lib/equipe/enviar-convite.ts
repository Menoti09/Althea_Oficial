import { createClient } from "@supabase/supabase-js";
import { URL_OFICIAL } from "@/lib/url-publica";
import { erro } from "@/lib/i18n/server";

/**
 * E-mail do convite, mandado pelo próprio Supabase Auth (o SMTP do Resend já
 * configurado) — sem service role: é o mesmo `signInWithOtp` que qualquer
 * visitante pode chamar com a anon key.
 *
 * - E-mail sem conta (o normal): o Supabase cria a conta e manda o template
 *   "Confirm signup", que tem um trecho só pra convite (`.Data.convite_clinica`,
 *   ver supabase/templates/confirmar-cadastro.html). O clique confirma o e-mail
 *   e já abre a sessão; o link leva pra /convite, onde a pessoa cria a senha.
 * - E-mail que já tem conta: vai o template "Magic Link"
 *   (supabase/templates/link-magico.html), mesmo destino.
 *
 * Cliente próprio, sem cookies: chamar pelo cliente da sessão do gestor
 * mexeria na sessão dele.
 */
export async function enviarEmailConvite(input: {
  email: string;
  nome: string | null;
  clinicaNome: string;
  gestorNome: string | null;
}): Promise<string | null> {
  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, flowType: "implicit" },
  });

  const { error } = await supabase.auth.signInWithOtp({
    email: input.email,
    options: {
      shouldCreateUser: true,
      emailRedirectTo: `${URL_OFICIAL}/auth/callback?next=/convite`,
      data: {
        convite_clinica: input.clinicaNome,
        ...(input.gestorNome ? { convite_gestor: input.gestorNome } : {}),
        ...(input.nome ? { full_name: input.nome } : {}),
      },
    },
  });

  if (!error) return null;

  console.error("enviarEmailConvite:", error);
  const motivo = `${error.code ?? ""} ${error.message}`.toLowerCase();
  if (error.status === 429 || motivo.includes("rate limit") || motivo.includes("security purposes")) {
    return erro("Aguarde um minuto antes de reenviar o e-mail para esse endereço.");
  }
  if (motivo.includes("signups not allowed") || motivo.includes("signup_disabled")) {
    return erro("Os cadastros estão desligados no Supabase. Ative em Authentication → Sign In / Providers.");
  }
  return erro("Não foi possível enviar o e-mail do convite agora. Tente reenviar em instantes.");
}
