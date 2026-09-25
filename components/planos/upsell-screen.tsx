"use client";

import Link from "next/link";
import { Sparkles, type LucideIcon } from "lucide-react";
import { PLANOS, linkAssinarWhatsApp } from "@/lib/planos/config";
import { useT } from "@/components/i18n/i18n-provider";

interface UpsellScreenProps {
  icon: LucideIcon;
  titulo: string;
  descricao: string;
}

/** Tela mostrada no lugar do conteúdo real quando o módulo é exclusivo do
 *  plano Profissional e a clínica está no Essencial (fora do trial). O item
 *  continua visível no menu (com selo "PRO") — só o conteúdo é trocado por
 *  isso, nunca escondido nem meio-apagado. */
export function UpsellScreen({ icon: Icon, titulo, descricao }: UpsellScreenProps) {
  const t = useT().shell.upsell;
  const profissional = PLANOS.find((p) => p.id === "profissional")!;

  return (
    <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-dashed border-neutral-300 bg-white px-6 py-16 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-navy/5">
        <Icon className="h-6 w-6 text-navy" strokeWidth={1.75} />
      </div>
      <div>
        <h2 className="text-lg font-semibold text-navy">{titulo}</h2>
        <p className="mt-1 max-w-sm text-sm text-neutral-500">{descricao}</p>
      </div>

      <span className="flex items-center gap-1.5 rounded-full bg-amber/10 px-3 py-1 text-xs font-semibold text-amber">
        <Sparkles className="h-3 w-3" strokeWidth={2.2} />
        {t.disponivel}
      </span>

      <div className="mt-2 flex items-center gap-3">
        <a
          href={linkAssinarWhatsApp(profissional.nome)}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-lg bg-green px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90"
        >
          {t.upgrade}
        </a>
        <Link
          href="/planos"
          className="text-sm font-medium text-neutral-500 hover:text-navy"
        >
          {t.verPlanos}
        </Link>
      </div>
    </div>
  );
}
