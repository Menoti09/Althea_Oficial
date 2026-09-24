"use client";

import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirectTo") ?? "/dashboard";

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
      if (signInError.message.toLowerCase().includes("email not confirmed")) {
        setPrecisaConfirmarEmail(true);
      } else {
        setError("E-mail ou senha inválidos.");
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
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    setIsLoading(false);

    if (!resendError) setReenviado(true);
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-semibold text-navy">Althea</h1>
          <p className="mt-1 text-sm text-neutral-500">
            Entre para acessar sua clínica
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-neutral-200 bg-white p-6 shadow-sm"
        >
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="email"
                className="text-sm font-medium text-navy"
              >
                E-mail
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                placeholder="voce@clinica.com"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="password"
                className="text-sm font-medium text-navy"
              >
                Senha
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                placeholder="••••••••"
              />
              <Link
                href="/esqueci-senha"
                className="self-end text-xs font-medium text-neutral-500 hover:text-green"
              >
                Esqueci minha senha
              </Link>
            </div>

            {error && (
              <p className="text-sm text-red" role="alert">
                {error}
              </p>
            )}

            {precisaConfirmarEmail && (
              <div className="rounded-lg bg-amber/10 p-3">
                <p className="text-sm text-navy">
                  Confirme seu e-mail antes de entrar — mandamos um link pra{" "}
                  <strong>{email}</strong> quando você criou a conta.
                </p>
                {reenviado ? (
                  <p className="mt-1.5 text-xs text-green">E-mail reenviado.</p>
                ) : (
                  <button
                    type="button"
                    onClick={handleReenviarConfirmacao}
                    disabled={isLoading}
                    className="mt-1.5 text-xs font-medium text-green hover:underline disabled:opacity-60"
                  >
                    Reenviar e-mail de confirmação
                  </button>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="mt-2 rounded-lg bg-green px-3 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoading ? "Entrando..." : "Entrar"}
            </button>

            <Link
              href="/cadastro"
              className="text-center text-sm font-medium text-neutral-500 hover:text-navy"
            >
              Não tem conta? Criar conta
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
