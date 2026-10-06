"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Users } from "lucide-react";
import { aceitarConvite } from "@/app/convite/actions";
import { createClient } from "@/lib/supabase/client";
import { CampoSenha } from "@/components/auth/campo-senha";
import { useT, useTraduzErro } from "@/components/i18n/i18n-provider";
import { rich } from "@/lib/i18n/rich";

export interface ConviteAberto {
  id: string;
  clinicaNome: string;
}

interface AceitarConviteProps {
  convites: ConviteAberto[];
  email: string;
  nomeInicial: string;
  /** Conta criada pelo próprio convite: ainda não tem senha que a pessoa saiba. */
  precisaSenha: boolean;
}

const INPUT =
  "rounded-lg border border-neutral-300 px-3 py-2 text-sm text-ink outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green";

export function AceitarConvite({ convites, email, nomeInicial, precisaSenha }: AceitarConviteProps) {
  const { convite: t, comum } = useT().auth;
  const traduzErro = useTraduzErro();
  const router = useRouter();
  const [nome, setNome] = useState(nomeInicial);
  const [senha, setSenha] = useState("");
  const [confirmar, setConfirmar] = useState("");
  // Se a senha salvou e o aceite falhou, tentar de novo não pede a senha outra vez.
  const [senhaSalva, setSenhaSalva] = useState(!precisaSenha);
  const [entrando, setEntrando] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [principal, ...outros] = convites;

  async function entrar(convite: ConviteAberto) {
    setErro(null);
    if (!senhaSalva) {
      if (senha.length < 6) {
        setErro(traduzErro("A senha precisa ter pelo menos 6 caracteres."));
        return;
      }
      if (senha !== confirmar) {
        setErro(comum.senhasDiferentes);
        return;
      }
    }

    setEntrando(convite.id);

    if (!senhaSalva) {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({
        password: senha,
        data: { senha_definida: true, ...(nome.trim() ? { full_name: nome.trim() } : {}) },
      });
      if (error) {
        console.error("convite: falha ao salvar a senha", error);
        const motivo = `${error.code ?? ""} ${error.message}`.toLowerCase();
        setErro(motivo.includes("weak") || motivo.includes("password") ? comum.senhaInvalida : traduzErro("Não foi possível salvar sua senha. Tente novamente."));
        setEntrando(null);
        return;
      }
      setSenhaSalva(true);
    }

    const result = await aceitarConvite(convite.id);
    if (result.error) {
      setErro(result.error);
      setEntrando(null);
      return;
    }

    router.replace("/dashboard");
    router.refresh();
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    void entrar(principal);
  }

  return (
    <div className="w-full max-w-sm">
      <div className="mb-6 flex flex-col items-center text-center">
        <div className="chip-tint tint-green flex h-12 w-12 items-center justify-center rounded-2xl">
          <Users className="h-5 w-5" strokeWidth={2.2} />
        </div>
        <h1 className="mt-4 text-2xl font-semibold text-ink">{t.titulo}</h1>
        <p className="mt-1.5 text-sm text-neutral-500">{rich(t.texto(principal.clinicaNome))}</p>
      </div>

      <form onSubmit={handleSubmit} className="rounded-xl border border-neutral-200 bg-card p-6 shadow-sm">
        <div className="flex flex-col gap-4">
          {!senhaSalva && <p className="text-sm text-neutral-600">{t.criarSenha}</p>}

          <div className="flex flex-col gap-1.5">
            <label htmlFor="convite-email" className="text-sm font-medium text-ink">
              {t.email}
            </label>
            <input id="convite-email" type="email" value={email} readOnly className={`${INPUT} bg-ink/[0.04] text-neutral-600`} />
          </div>

          {!senhaSalva && (
            <>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="convite-nome" className="text-sm font-medium text-ink">
                  {t.nome}
                </label>
                <input
                  id="convite-nome"
                  type="text"
                  autoComplete="name"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  className={INPUT}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="convite-senha" className="text-sm font-medium text-ink">
                  {t.senha}
                </label>
                <CampoSenha
                  id="convite-senha"
                  autoComplete="new-password"
                  required
                  minLength={6}
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  placeholder="••••••••"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="convite-confirmar" className="text-sm font-medium text-ink">
                  {t.confirmarSenha}
                </label>
                <CampoSenha
                  id="convite-confirmar"
                  autoComplete="new-password"
                  required
                  minLength={6}
                  value={confirmar}
                  onChange={(e) => setConfirmar(e.target.value)}
                  placeholder="••••••••"
                />
              </div>
            </>
          )}

          {erro && (
            <p className="text-sm text-red" role="alert">
              {erro}
            </p>
          )}

          <button
            type="submit"
            disabled={entrando !== null}
            className="mt-1 rounded-lg bg-green px-3 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {entrando === principal.id ? t.entrando : t.entrar}
          </button>
        </div>
      </form>

      {outros.length > 0 && (
        <div className="mt-4 rounded-xl border border-neutral-200 bg-card p-4">
          <p className="text-[13px] text-neutral-500">{t.outrosConvites}</p>
          <ul className="mt-2 flex flex-col gap-2">
            {outros.map((convite) => (
              <li key={convite.id} className="flex items-center justify-between gap-3">
                <span className="text-sm font-semibold text-ink">{convite.clinicaNome}</span>
                <button
                  type="button"
                  onClick={() => void entrar(convite)}
                  disabled={entrando !== null}
                  className="rounded-lg border border-neutral-300 px-3 py-1.5 text-[13px] font-semibold text-neutral-600 hover:text-ink disabled:opacity-60"
                >
                  {entrando === convite.id ? t.entrando : t.entrar}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <Link
        href="/onboarding?ignorarConvite=1"
        className="mt-5 block text-center text-xs font-medium text-neutral-400 hover:text-ink"
      >
        {t.criarClinica}
      </Link>
    </div>
  );
}
