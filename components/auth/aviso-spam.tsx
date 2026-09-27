"use client";

import { useT } from "@/components/i18n/i18n-provider";
import { rich } from "@/lib/i18n/rich";
import { cn } from "@/lib/utils";

/** Dica de spam/lixo eletrônico nas telas que dizem "mandamos um e-mail" —
 *  domínio novo costuma cair lá nos primeiros envios (aconteceu no iCloud). */
export function AvisoSpam({ className }: { className?: string }) {
  const t = useT().auth.comum;
  return <p className={cn("text-xs leading-relaxed text-neutral-500", className)}>{rich(t.olheSpam)}</p>;
}
