"use client";

import Link from "next/link";
import { CheckCircle2, Clock } from "lucide-react";
import { PLANOS } from "@/lib/planos/config";
import type { AssinaturaStatus } from "@/lib/auth/get-clinica";
import { useT } from "@/components/i18n/i18n-provider";
import { SincronizacaoAviso } from "@/components/assinatura/sincronizacao-aviso";
import { Aviso } from "@/components/ui/aviso";

function diasRestantes(trialTerminaEm: string | null): number | null {
  if (!trialTerminaEm) return null;
  const ms = new Date(trialTerminaEm).getTime() - Date.now();
  return Math.max(0, Math.ceil(ms / (1000 * 60 * 60 * 24)));
}

export function PlanoCard({ status }: { status: AssinaturaStatus }) {
  const { shell, planos } = useT();
  const t = shell.plano;
  const dias = diasRestantes(status.trialTerminaEm);
  // Quem já pagou durante o teste é assinante: não mostra mais "teste grátis".
  const pago = status.statusAssinatura === "ativa";
  const emTeste = status.emTrial && !pago;
  const planoAtual = PLANOS.find(
    (p) => p.id === (pago ? status.planoPago ?? status.planoEfetivo : status.planoEfetivo)
  );
  // Assinante que começou a troca de plano e ainda não pagou a fatura nova.
  const trocaAgendada =
    pago && status.planoEscolhido && status.planoEscolhido !== planoAtual?.id ? status.planoEscolhido : null;
  const planoParaUpgrade =
    !emTeste && planoAtual?.id === "essencial" ? PLANOS.find((p) => p.id === "profissional") : null;

  return (
    <div className="glass-card rounded-2xl p-6 shadow-panel">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            {emTeste ? (
              <Clock className="h-4 w-4 text-amber" strokeWidth={2} />
            ) : (
              <CheckCircle2 className="h-4 w-4 text-green-ink" strokeWidth={2} />
            )}
            <h2 className="text-sm font-semibold text-ink">
              {emTeste ? t.trial(dias) : t.ativo(planos[planoAtual?.id ?? "essencial"].nome)}
            </h2>
          </div>
          {emTeste && !status.planoEscolhido ? null : (
            <p className="mt-1 text-sm text-neutral-500">
              {emTeste && status.planoEscolhido
                ? t.depoisDoTeste(planos[status.planoEscolhido].nome)
                : planoAtual
                  ? t.porMes(planoAtual.precoMensal)
                  : null}
            </p>
          )}
          {trocaAgendada && (
            <p className="mt-1 text-xs text-neutral-500">{t.trocaAgendada(planos[trocaAgendada].nome)}</p>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/planos"
            className="rounded-lg border border-neutral-300 px-3 py-1.5 text-sm font-medium text-ink transition-colors hover:bg-neutral-100"
          >
            {t.verPlanos}
          </Link>
          {emTeste && (
            <Link
              href={`/assinatura?plano=${status.planoEscolhido ?? "profissional"}`}
              className="rounded-lg bg-green px-3 py-1.5 text-sm font-medium text-white transition-opacity hover:opacity-90"
            >
              {t.assinarAgora}
            </Link>
          )}
          {planoParaUpgrade && (
            <Link
              href={`/assinatura?plano=${planoParaUpgrade.id}`}
              className="rounded-lg bg-green px-3 py-1.5 text-sm font-medium text-white transition-opacity hover:opacity-90"
            >
              {t.upgrade}
            </Link>
          )}
        </div>
      </div>
      {emTeste && !status.planoEscolhido && (
        <Aviso className="mt-4">
          <span className="font-semibold">{t.semPlano}</span>
        </Aviso>
      )}
      {status.sincronizacao && (
        <div className="mt-4">
          <SincronizacaoAviso sincronizacao={status.sincronizacao} />
        </div>
      )}
    </div>
  );
}
