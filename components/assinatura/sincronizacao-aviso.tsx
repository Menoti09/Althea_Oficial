"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import type { Sincronizacao } from "@/lib/asaas/sincronizar";
import { useT } from "@/components/i18n/i18n-provider";

/** Situação da assinatura no Asaas quando ela ainda não foi liberada aqui.
 *  "Verificar" só recarrega: a checagem roda no servidor a cada carregamento
 *  (getAssinaturaStatus). */
export function SincronizacaoAviso({ sincronizacao }: { sincronizacao: Sincronizacao | null }) {
  const t = useT().shell.plano;
  const router = useRouter();
  const [verificando, startTransition] = useTransition();

  if (!sincronizacao || sincronizacao.estado === "inativa") return null;

  if (sincronizacao.estado === "liberada") {
    return (
      <p className="flex items-center gap-2 rounded-lg bg-green/10 p-3 text-sm font-medium text-green-ink" role="status">
        <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={2} />
        {t.liberado}
      </p>
    );
  }

  const falha = sincronizacao.estado === "falha";

  return (
    <div className={`rounded-xl p-4 ${falha ? "aviso-critico" : "bg-neutral-100"}`} role="status">
      <p className={`text-sm text-ink ${falha ? "font-semibold" : ""}`}>{falha ? t.falha : t.aguardando}</p>
      {falha && <p className="mt-1 text-xs text-neutral-500">{t.motivos[sincronizacao.motivo]}</p>}
      <button
        type="button"
        onClick={() => startTransition(() => router.refresh())}
        disabled={verificando}
        className="mt-3 rounded-lg border border-neutral-300 px-3 py-1.5 text-sm font-medium text-ink transition-colors hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {verificando ? t.verificando : t.verificar}
      </button>
    </div>
  );
}
