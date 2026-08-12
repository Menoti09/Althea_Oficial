"use client";

import { usePathname, useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { PERIODO_OPTIONS, type PeriodoFiltro } from "@/lib/relatorios/period";

interface PeriodoFilterProps {
  periodoAtual: PeriodoFiltro;
}

export function PeriodoFilter({ periodoAtual }: PeriodoFilterProps) {
  const router = useRouter();
  const pathname = usePathname();

  return (
    <div className="flex flex-wrap items-center gap-1 rounded-lg bg-neutral-100 p-1">
      {PERIODO_OPTIONS.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => router.push(`${pathname}?periodo=${option.value}`)}
          className={cn(
            "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
            periodoAtual === option.value
              ? "bg-white text-navy shadow-sm"
              : "text-neutral-500 hover:text-navy"
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
