"use client";

import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { urlPublica } from "@/lib/url-publica";
import { useT } from "@/components/i18n/i18n-provider";
import { AvisoSpam } from "@/components/auth/aviso-spam";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { ThemeToggle } from "@/components/theme/theme-toggle";

export default function EsqueciSenhaPage() {
  return (
    <Suspense fallback={null}>
      <EsqueciSenhaForm />
    </Suspense>
  );
}

function EsqueciSenhaForm() {
  const { comum, esqueci: t } = useT().auth;
  const erroLink = useSearchParams().get("erro");
  const avisoLink =
    erroLink === "outro_aparelho" ? t.outroAparelho : erroLink === "link_expirado" ? t.linkExpirado : null;
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviado, setEnviado] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsLoading(true);

    const supabase = createClient();
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${urlPublica()}/auth/callback?next=/redefinir-senha`,
    });

    setIsLoading(false);

    if (resetError) {
      console.error("esqueci-senha: falha ao enviar email", resetError);
      setError(t.erro);
      return;
    }

    // Sempre mostra sucesso, mesmo se o e-mail não existir — não dá pra
    // revelar se um e-mail tem conta ou não (isso seria um vazamento de
    // informação sobre quem é cliente da Althea).
    setEnviado(true);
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
          <p className="mt-1 text-sm text-neutral-500">{t.subtitulo}</p>
        </div>

        <div className="rounded-xl border border-neutral-200 bg-card p-6 shadow-sm">
          {enviado ? (
            <div className="flex flex-col gap-3 text-center">
              <p className="text-sm text-ink">
                {t.enviadoInicio} <strong>{email}</strong> {t.enviadoFim}
              </p>
              <AvisoSpam />
              <Link href="/login" className="text-sm font-medium text-green-ink hover:underline">
                {comum.voltarLogin}
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              {avisoLink && (
                <p className="rounded-lg bg-amber/10 p-3 text-sm text-ink" role="status">
                  {avisoLink}
                </p>
              )}
              <p className="text-sm text-neutral-500">
                {t.instrucao}
              </p>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="email" className="text-sm font-medium text-ink">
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

              {error && (
                <p className="text-sm text-red" role="alert">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="mt-2 rounded-lg bg-green px-3 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isLoading ? t.enviando : t.enviar}
              </button>

              <Link
                href="/login"
                className="text-center text-sm font-medium text-neutral-500 hover:text-ink"
              >
                {comum.voltarLogin}
              </Link>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
