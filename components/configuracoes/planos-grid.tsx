"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import { PLANOS } from "@/lib/planos/config";
import type { AssinaturaStatus } from "@/lib/auth/get-clinica";
import { useT } from "@/components/i18n/i18n-provider";
import { cn } from "@/lib/utils";

/** Os planos pagos lado a lado no módulo Configurações > Plano, com o plano
 *  atual (ou o escolhido pra depois do teste) marcado. */
export function PlanosGrid({ status }: { status: AssinaturaStatus }) {
  const { shell, planos } = useT();
  const t = shell.plano;
  const pago = status.statusAssinatura === "ativa";
  const atual = pago ? status.planoPago ?? status.planoEfetivo : null;

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      {PLANOS.map((plano) => {
        const texto = planos[plano.id];
        const ehAtual = atual === plano.id;
        const ehEscolhido = !pago && status.planoEscolhido === plano.id;
        const destaque = plano.id === "profissional";

        return (
          <div
            key={plano.id}
            className={cn(
              "flex flex-col rounded-2xl p-6",
              destaque ? "glass-tint tint-green" : "glass-card shadow-panel"
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-extrabold text-ink">{texto.nome}</h3>
                <p className="mt-1 text-sm text-neutral-500">{texto.descricao}</p>
              </div>
              {(ehAtual || ehEscolhido) && (
                <span className="chip-tint tint-green shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold">
                  {ehAtual ? t.atual : t.escolhido}
                </span>
              )}
            </div>

            <p className="mt-4 text-[34px] font-extrabold tracking-tight text-ink">
              R$ {plano.precoMensal}
              <span className="text-sm font-semibold text-neutral-500">{t.mes}</span>
            </p>

            <ul className="mt-4 flex flex-1 flex-col gap-2.5">
              {texto.recursos.map((recurso) => (
                <li key={recurso} className="flex items-start gap-2.5 text-sm text-neutral-700">
                  <span className="chip-tint tint-green mt-px flex h-5 w-5 shrink-0 items-center justify-center rounded-full">
                    <Check className="h-3 w-3" strokeWidth={3} />
                  </span>
                  {recurso}
                </li>
              ))}
            </ul>

            {!ehAtual && (
              <Link
                href={`/assinatura?plano=${plano.id}`}
                className={cn(
                  "mt-6 rounded-xl px-4 py-2.5 text-center text-sm font-semibold transition-opacity hover:opacity-90",
                  destaque ? "bg-green text-white" : "border border-neutral-300 text-ink hover:bg-neutral-100"
                )}
              >
                {t.assinarEste}
              </Link>
            )}
          </div>
        );
      })}
    </div>
  );
}
