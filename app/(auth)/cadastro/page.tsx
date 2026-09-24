"use client";

import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function CadastroPage() {
  return (
    <Suspense fallback={null}>
      <CadastroForm />
    </Suspense>
  );
}

function CadastroForm() {
  const searchParams = useSearchParams();
  const planoEscolhido = searchParams.get("plano");

  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [contaCriada, setContaCriada] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [reenviado, setReenviado] = useState(false);
  const [isResending, setIsResending] = useState(false);

  async function handleReenviar() {
    setIsResending(true);
    setError(null);
    const supabase = createClient();
    const { error: resendError } = await supabase.auth.resend({
      type: "signup",
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    setIsResending(false);

    if (resendError) {
      console.error("cadastro: falha ao reenviar confirmacao", resendError);
      setError("Não foi possível reenviar agora. Tente de novo em alguns instantes.");
      return;
    }

    setReenviado(true);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (password !== confirmPassword) {
      setError("As senhas não coincidem.");
      return;
    }

    setIsLoading(true);

    const supabase = createClient();
    const { error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: nome,
          plano_escolhido:
            planoEscolhido === "essencial" || planoEscolhido === "profissional"
              ? planoEscolhido
              : null,
        },
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    setIsLoading(false);

    if (signUpError) {
      // Erro real vai só pro console — mensagem pro usuário fica amigável,
      // mas sem isso aqui não dá pra diagnosticar nada (a chamada vai
      // direto pro Supabase, nunca passa pelo meu servidor).
      console.error("cadastro: falha no signUp", signUpError);

      if (signUpError.message.toLowerCase().includes("already registered")) {
        setError("Esse e-mail já tem uma conta. Tente entrar em vez de cadastrar.");
      } else if (signUpError.message.toLowerCase().includes("password")) {
        setError("Senha inválida — use pelo menos 6 caracteres.");
      } else if (signUpError.message.toLowerCase().includes("rate limit")) {
        setError("Muitas tentativas seguidas. Aguarde um pouco e tente de novo.");
      } else {
        setError(`Não foi possível criar sua conta: ${signUpError.message}`);
      }

      return;
    }

    // Com "Confirm email" ativo no Supabase, a conta existe mas não pode
    // logar ainda — mostra isso em vez de já mandar pro login, senão a
    // pessoa tenta entrar e recebe um erro sem entender por quê.
    setContaCriada(true);
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-semibold text-navy">Althea</h1>
          <p className="mt-1 text-sm text-neutral-500">
            Crie sua conta para começar
          </p>
        </div>

        <div className="rounded-xl border border-neutral-200 bg-white p-6 shadow-sm">
        {contaCriada ? (
          <div className="flex flex-col gap-3 text-center">
            <p className="text-sm text-navy">
              Conta criada! Mandamos um link de confirmação pra{" "}
              <strong>{email}</strong> — clica nele pra ativar sua conta e
              continuar o cadastro da clínica.
            </p>

            {error && (
              <p className="text-sm text-red" role="alert">
                {error}
              </p>
            )}

            {reenviado ? (
              <p className="text-sm text-green">E-mail reenviado — olha também a caixa de spam.</p>
            ) : (
              <button
                type="button"
                onClick={handleReenviar}
                disabled={isResending}
                className="text-sm font-medium text-neutral-500 hover:text-navy disabled:opacity-60"
              >
                {isResending ? "Reenviando..." : "Não chegou? Reenviar e-mail"}
              </button>
            )}

            <Link href="/login" className="text-sm font-medium text-green hover:underline">
              Já confirmei, ir para o login
            </Link>
          </div>
        ) : (
        <form onSubmit={handleSubmit}>
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="nome" className="text-sm font-medium text-navy">
                Nome completo
              </label>
              <input
                id="nome"
                name="nome"
                type="text"
                autoComplete="name"
                required
                value={nome}
                onChange={(event) => setNome(event.target.value)}
                className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                placeholder="Seu nome"
              />
            </div>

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
                autoComplete="new-password"
                required
                minLength={6}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                placeholder="••••••••"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="confirmPassword"
                className="text-sm font-medium text-navy"
              >
                Confirmar senha
              </label>
              <input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                placeholder="••••••••"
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
              {isLoading ? "Criando conta..." : "Criar conta"}
            </button>

            <p className="text-center text-xs text-neutral-400">
              Ao criar sua conta, você concorda com a{" "}
              <Link href="/privacidade" className="underline hover:text-navy">
                Política de Privacidade
              </Link>{" "}
              da Althea.
            </p>

            <Link
              href="/login"
              className="text-center text-sm font-medium text-neutral-500 hover:text-navy"
            >
              Já tem conta? Entrar
            </Link>
          </div>
        </form>
        )}
        </div>
      </div>
    </div>
  );
}
