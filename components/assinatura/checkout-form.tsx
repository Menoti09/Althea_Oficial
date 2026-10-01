"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { iniciarAssinatura } from "@/app/assinatura/actions";
import { useT } from "@/components/i18n/i18n-provider";
import { formatarCpfCnpj } from "@/lib/documento";

export function CheckoutForm({ plano, documentoInicial = "" }: { plano: string; documentoInicial?: string }) {
  const t = useT().auth.checkout;
  const [documento, setDocumento] = useState(documentoInicial);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [faturaUrl, setFaturaUrl] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setEnviando(true);
    const result = await iniciarAssinatura({ plano, cpfCnpj: documento });
    setEnviando(false);

    if (result.error || !result.url) {
      setError(result.error);
      return;
    }

    // Aberta depois de um await, a aba nova pode ser bloqueada como pop-up;
    // nesse caso vai na mesma aba mesmo.
    const aba = window.open(result.url, "_blank");
    if (!aba) {
      window.location.href = result.url;
      return;
    }
    aba.opener = null;
    setFaturaUrl(result.url);
  }

  if (faturaUrl) {
    return (
      <div className="flex flex-col gap-3" role="status">
        <p className="text-sm text-ink">{t.faturaAberta}</p>
        <p className="text-xs text-neutral-500">{t.aposPagar}</p>
        <div className="mt-2 flex flex-wrap gap-3">
          <a
            href={faturaUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 rounded-lg border border-neutral-300 px-4 py-2 text-sm font-medium text-ink hover:bg-neutral-100"
          >
            <ExternalLink className="h-4 w-4" />
            {t.abrirFatura}
          </a>
          <Link
            href="/dashboard"
            className="rounded-lg bg-green px-4 py-2 text-sm font-medium text-white hover:opacity-90"
          >
            {t.voltarSistema}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="documento" className="text-sm font-medium text-ink">
          {t.documento}
        </label>
        <input
          id="documento"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          required
          value={documento}
          onChange={(e) => setDocumento(formatarCpfCnpj(e.target.value))}
          placeholder={t.documentoPh}
          className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-ink outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
        />
        <p className="text-xs text-neutral-500">{t.documentoAjuda}</p>
      </div>

      {error && (
        <p className="text-sm text-red" role="alert">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={enviando}
        className="rounded-lg bg-green px-4 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {enviando ? t.gerando : t.continuar}
      </button>
      <p className="text-center text-xs text-neutral-500">{t.formas}</p>
    </form>
  );
}
