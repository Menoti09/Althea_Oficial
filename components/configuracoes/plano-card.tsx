import Link from "next/link";
import { CheckCircle2, Clock } from "lucide-react";
import { PLANOS, linkAssinarWhatsApp } from "@/lib/planos/config";
import type { AssinaturaStatus } from "@/lib/auth/get-clinica";

function diasRestantes(trialTerminaEm: string | null): number | null {
  if (!trialTerminaEm) return null;
  const ms = new Date(trialTerminaEm).getTime() - Date.now();
  return Math.max(0, Math.ceil(ms / (1000 * 60 * 60 * 24)));
}

export function PlanoCard({ status }: { status: AssinaturaStatus }) {
  const dias = diasRestantes(status.trialTerminaEm);
  const planoAtual = PLANOS.find((p) => p.id === status.planoEfetivo);
  const planoParaUpgrade = status.planoEfetivo === "essencial"
    ? PLANOS.find((p) => p.id === "profissional")
    : null;

  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-panel">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            {status.emTrial ? (
              <Clock className="h-4 w-4 text-amber" strokeWidth={2} />
            ) : (
              <CheckCircle2 className="h-4 w-4 text-green" strokeWidth={2} />
            )}
            <h2 className="text-sm font-semibold text-navy">
              {status.emTrial
                ? `Teste grátis — acesso completo${dias !== null ? ` (faltam ${dias} dia${dias === 1 ? "" : "s"})` : ""}`
                : `Plano ${planoAtual?.nome ?? "Essencial"} ativo`}
            </h2>
          </div>
          <p className="mt-1 text-sm text-neutral-500">
            {status.emTrial
              ? status.planoEscolhido
                ? `Depois do teste, você continua no plano ${PLANOS.find((p) => p.id === status.planoEscolhido)?.nome ?? status.planoEscolhido}.`
                : "Nenhum plano escolhido ainda — escolha um antes do teste acabar para não perder acesso."
              : `R$ ${planoAtual?.precoMensal ?? "—"}/mês.`}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/planos"
            className="rounded-lg border border-neutral-300 px-3 py-1.5 text-sm font-medium text-navy transition-colors hover:bg-neutral-100"
          >
            Ver planos
          </Link>
          {planoParaUpgrade && (
            <a
              href={linkAssinarWhatsApp(planoParaUpgrade.nome)}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg bg-green px-3 py-1.5 text-sm font-medium text-white transition-opacity hover:opacity-90"
            >
              Fazer upgrade
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
