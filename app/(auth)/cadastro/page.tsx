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
import { PLANOS } from "@/lib/planos/config";
import { cn } from "@/lib/utils";

export default function CadastroPage() {
  return (
    <Suspense fallback={null}>
      <CadastroForm />
    </Suspense>
  );
}

type PlanoId = (typeof PLANOS)[number]["id"];

function planoDaUrl(valor: string | null): PlanoId | null {
  return PLANOS.find((p) => p.id === valor)?.id ?? null;
}

function CadastroForm() {
  const { comum, cadastro: t } = useT().auth;
  const planosTexto = useT().planos;
  const searchParams = useSearchParams();
  const [planoEscolhido, setPlanoEscolhido] = useState<PlanoId | null>(
    planoDaUrl(searchParams.get("plano"))
  );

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
      options: { emailRedirectTo: `${urlPublica()}/auth/callback` },
    });
    setIsResending(false);

    if (resendError) {
      console.error("cadastro: falha ao reenviar confirmacao", resendError);
      setError(t.erroReenviar);
      return;
    }

    setReenviado(true);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (password !== confirmPassword) {
      setError(comum.senhasDiferentes);
      return;
    }

    setIsLoading(true);

    const supabase = createClient();
    const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: nome,
          plano_escolhido: planoEscolhido,
        },
        emailRedirectTo: `${urlPublica()}/auth/callback`,
      },
    });

    setIsLoading(false);

    if (signUpError) {
      // Erro real vai só pro console — mensagem pro usuário fica amigável,
      // mas sem isso aqui não dá pra diagnosticar nada (a chamada vai
      // direto pro Supabase, nunca passa pelo meu servidor).
      console.error("cadastro: falha no signUp", signUpError);

      if (signUpError.message.toLowerCase().includes("already registered")) {
        setError(t.erroJaExiste);
      } else if (signUpError.message.toLowerCase().includes("password")) {
        setError(comum.senhaInvalida);
      } else if (signUpError.message.toLowerCase().includes("rate limit")) {
        setError(t.erroMuitasTentativas);
      } else {
        setError(`${t.erroGenerico} ${signUpError.message}`);
      }

      return;
    }

    // E-mail que já tem conta confirmada: com "Confirm email" ativo, o
    // Supabase não devolve erro — devolve um usuário "de mentira" sem
    // identities e NÃO manda e-mail nenhum. Sem essa checagem a tela dizia
    // "mandamos um link" e a pessoa ficava esperando um e-mail que não vem.
    if (signUpData.user && signUpData.user.identities?.length === 0) {
      setError(t.erroJaExiste);
      return;
    }

    // Com "Confirm email" ativo no Supabase, a conta existe mas não pode
    // logar ainda — mostra isso em vez de já mandar pro login, senão a
    // pessoa tenta entrar e recebe um erro sem entender por quê.
    setContaCriada(true);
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

        <div className="rounded-xl border border-neutral-200 bg-card p-6 shadow-sm">
        {contaCriada ? (
          <div className="flex flex-col gap-3 text-center">
            <p className="text-sm text-ink">
              {t.contaCriada} <strong>{email}</strong> {t.contaCriadaFim}
            </p>
            <AvisoSpam />

            {error && (
              <p className="text-sm text-red" role="alert">
                {error}
              </p>
            )}

            {reenviado ? (
              <p className="text-sm text-green-ink">{t.reenviado}</p>
            ) : (
              <button
                type="button"
                onClick={handleReenviar}
                disabled={isResending}
                className="text-sm font-medium text-neutral-500 hover:text-ink disabled:opacity-60"
              >
                {isResending ? t.reenviando : t.naoChegou}
              </button>
            )}

            <Link href="/login" className="text-sm font-medium text-green-ink hover:underline">
              {t.jaConfirmei}
            </Link>
          </div>
        ) : (
        <form onSubmit={handleSubmit}>
          <div className="flex flex-col gap-4">
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1.5 text-sm font-medium text-ink">
                {t.planoLegenda}
              </legend>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: null, nome: t.decidirDepois, preco: "—" },
                  ...PLANOS.map((p) => ({ id: p.id, nome: planosTexto[p.id].nome, preco: `R$ ${p.precoMensal}${t.porMes}` })),
                ].map((opcao) => {
                  const ativo = planoEscolhido === opcao.id;
                  return (
                    <button
                      key={opcao.nome}
                      type="button"
                      onClick={() => setPlanoEscolhido(opcao.id)}
                      aria-pressed={ativo}
                      className={cn(
                        "rounded-lg border px-2 py-2 text-center transition-colors",
                        ativo
                          ? "border-green bg-green/5 ring-1 ring-green"
                          : "border-neutral-300 hover:border-neutral-400"
                      )}
                    >
                      <span className="block text-[13px] font-semibold text-ink">{opcao.nome}</span>
                      <span className="block text-[11px] text-neutral-500">{opcao.preco}</span>
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-neutral-500">
                {t.planoNota}{" "}
                <Link href="/planos" className="font-medium text-green-ink hover:underline">
                  {t.compararPlanos}
                </Link>
              </p>
            </fieldset>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="nome" className="text-sm font-medium text-ink">
                {t.nomeCompleto}
              </label>
              <input
                id="nome"
                name="nome"
                type="text"
                autoComplete="name"
                required
                value={nome}
                onChange={(event) => setNome(event.target.value)}
                className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-ink outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                placeholder={t.nomePh}
              />
            </div>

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
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="new-password"
                required
                minLength={6}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-ink outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                placeholder="••••••••"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="confirmPassword"
                className="text-sm font-medium text-ink"
              >
                {comum.confirmarSenha}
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
                className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-ink outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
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
              {isLoading ? t.criando : t.criar}
            </button>

            <p className="text-center text-xs text-neutral-400">
              {t.aceite}{" "}
              <Link href="/privacidade" className="underline hover:text-ink">
                {t.aceiteLink}
              </Link>
              {t.aceiteFim === "." ? "." : ` ${t.aceiteFim}`}
            </p>

            <Link
              href="/login"
              className="text-center text-sm font-medium text-neutral-500 hover:text-ink"
            >
              {t.jaTemConta}
            </Link>
          </div>
        </form>
        )}
        </div>
      </div>
    </div>
  );
}
