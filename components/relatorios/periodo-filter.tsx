"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { comModulo } from "@/lib/navegacao";
import { cn } from "@/lib/utils";
import { PERIODO_OPTIONS, type PeriodoFiltro } from "@/lib/calculos";
import { useT } from "@/components/i18n/i18n-provider";

interface PeriodoFilterProps {
  periodoAtual: PeriodoFiltro;
}

export function PeriodoFilter({ periodoAtual }: PeriodoFilterProps) {
  const t = useT().relatorios;
  const router = useRouter();
  const pathname = usePathname();
  const modulo = useSearchParams().get("modulo");

  return (
    <div className="segmentado flex flex-wrap items-center gap-1 rounded-xl p-1">
      {PERIODO_OPTIONS.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => router.push(comModulo(pathname, modulo, { periodo: option.value }))}
          className={cn(
            "rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors",
            periodoAtual === option.value
              ? "segmento-ativo text-ink"
              : "text-neutral-500 hover:text-ink"
          )}
        >
          {t.periodos[option.value]}
        </button>
      ))}
    </div>
  );
}
