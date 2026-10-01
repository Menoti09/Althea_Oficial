"use client";

import { Loader2 } from "lucide-react";
import { useT } from "@/components/i18n/i18n-provider";

/** Mostrado instantaneamente pelo Next.js ao trocar de módulo, enquanto o
 *  Server Component de destino busca dados — sem isso, a troca de módulo
 *  não dá nenhum feedback até a página inteira terminar de carregar. */
export function RouteLoading() {
  const t = useT().shell;
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3">
      <Loader2 className="h-6 w-6 animate-spin text-green-ink" strokeWidth={2} />
      <p className="text-sm text-neutral-400">{t.carregando}</p>
    </div>
  );
}
