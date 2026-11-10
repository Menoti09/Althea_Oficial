"use client";

import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { urlPublica } from "@/lib/url-publica";
import { destinoSeguro } from "@/lib/auth/destino-seguro";
import { useT } from "@/components/i18n/i18n-provider";
import { CampoSenha } from "@/components/auth/campo-senha";
import { AvisoSpam } from "@/components/auth/aviso-spam";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { ThemeToggle } from "@/components/theme/theme-toggle";

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const { comum, login: t } = useT().auth;
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = destinoSeguro(searchParams.get("redirectTo"));
  // Vindo do link do e-mail (app/auth/callback): confirmado em outro
  // aparelho, ou link expirado/já usado.
  const avisoLink =
    searchParams.get("confirmado") === "1"
      ? t.emailConfirmado
      : searchParams.get("erro") === "link_expirado"
        ? t.linkExpirado
        : searchParams.get("erro") === "convite_expirado"
          ? t.conviteExpirado
          : null;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [precisaConfirmarEmail, setPrecisaConfirmarEmail] = useState(false);
  const [reenviado, setReenviado] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPrecisaConfirmarEmail(false);
    setReenviado(false);
    setIsLoading(true);

    const supabase = createClient();
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    setIsLoading(false);

    if (signInError) {
      // Cada motivo com a sua mensagem: antes tudo virava "e-mail ou senha
      // inválidos", inclusive limite de tentativas e falha de rede.
      const motivo = `${signInError.code ?? ""} ${signInError.message}`.toLowerCase();
      if (motivo.includes("email_not_confirmed") || motivo.includes("email not confirmed")) {
        setPrecisaConfirmarEmail(true);
      } else if (motivo.includes("invalid_credentials") || motivo.includes("invalid login credentials")) {
        setError(t.credenciaisInvalidas);
      } else if (motivo.includes("rate limit") || signInError.status === 429) {
        setError(t.muitasTentativas);
      } else {
        console.error("login: falha no signIn", signInError);
        setError(t.erroGenerico);
      }
      return;
    }

    router.push(redirectTo);
    router.refresh();
  }

  async function handleReenviarConfirmacao() {
    setIsLoading(true);
    const supabase = createClient();
    const { error: resendError } = await supabase.auth.resend({
      type: "signup",
      email,
      options: { emailRedirectTo: `${urlPublica()}/auth/callback` },
    });
    setIsLoading(false);

    if (!resendError) setReenviado(true);
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface px-4">
      <div className="fixed right-4 top-4 flex items-center gap-2">
        <ThemeToggle />
        <LanguageSwitcher />
      </div>
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-semibold text-ink">Althea</h1>
          <p className="mt-1 text-sm text-neutral-500">
            {t.subtitulo}
          </p>
        </div>

        {avisoLink && (
          <p className="mb-4 rounded-lg bg-green/10 p-3 text-center text-sm text-ink" role="status">
            {avisoLink}
          </p>
        )}

        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-neutral-200 bg-card p-6 shadow-sm"
        >
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="email"
                className="text-sm font-medium text-ink"
              >
                {comum.email}
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-ink outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                placeholder="voce@clinica.com"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="password"
                className="text-sm font-medium text-ink"
              >
                {comum.senha}
              </label>
              <CampoSenha
                id="password"
                name="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="••••••••"
              />
              <Link
                href="/esqueci-senha"
                className="self-end text-xs font-medium text-neutral-500 hover:text-green-ink"
              >
                {t.esqueci}
              </Link>
            </div>

            {error && (
              <p className="text-sm text-red" role="alert">
                {error}
              </p>
            )}

            {precisaConfirmarEmail && (
              <div className="rounded-lg bg-amber/10 p-3">
                <p className="text-sm text-ink">
                  {t.confirmarAntes} <strong>{email}</strong> {t.confirmarAntesFim}
                </p>
                <AvisoSpam className="mt-1.5" />
                {reenviado ? (
                  <p className="mt-1.5 text-xs text-green-ink">{t.reenviado}</p>
                ) : (
                  <button
                    type="button"
                    onClick={handleReenviarConfirmacao}
                    disabled={isLoading}
                    className="mt-1.5 text-xs font-medium text-green-ink hover:underline disabled:opacity-60"
                  >
                    {t.reenviar}
                  </button>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="mt-2 rounded-lg bg-green px-3 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoading ? t.entrando : t.entrar}
            </button>

            <Link
              href="/cadastro"
              className="text-center text-sm font-medium text-neutral-500 hover:text-ink"
            >
              {t.semConta}
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
