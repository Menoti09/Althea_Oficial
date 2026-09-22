"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";

interface MesFilterProps {
  /** Meses atrás do mês corrente (0 = mês atual). */
  mesesAtras: number;
  /** Primeiro dia do mês exibido, para rotular o controle. */
  mesReferencia: Date;
}

const MES_LABEL_FORMATTER = new Intl.DateTimeFormat("pt-BR", {
  month: "long",
  year: "numeric",
  timeZone: "America/Sao_Paulo",
});

export function MesFilter({ mesesAtras, mesReferencia }: MesFilterProps) {
  const router = useRouter();
  const pathname = usePathname();

  const label = MES_LABEL_FORMATTER.format(mesReferencia);
  const labelCapitalizado = label.charAt(0).toUpperCase() + label.slice(1);

  function irPara(novoMesesAtras: number) {
    if (novoMesesAtras <= 0) {
      router.push(pathname);
    } else {
      router.push(`${pathname}?mes=${novoMesesAtras}`);
    }
  }

  return (
    <div className="flex items-center gap-1 rounded-lg bg-neutral-100 p-1">
      <button
        type="button"
        onClick={() => irPara(mesesAtras + 1)}
        className="flex h-7 w-7 items-center justify-center rounded-md text-neutral-500 transition-colors hover:bg-white hover:text-navy"
        aria-label="Mês anterior"
      >
        <ChevronLeft className="h-4 w-4" strokeWidth={2.2} />
      </button>

      <span className="min-w-[132px] px-1 text-center text-sm font-semibold text-navy">
        {labelCapitalizado}
      </span>

      <button
        type="button"
        onClick={() => irPara(mesesAtras - 1)}
        disabled={mesesAtras === 0}
        className="flex h-7 w-7 items-center justify-center rounded-md text-neutral-500 transition-colors hover:bg-white hover:text-navy disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent"
        aria-label="Próximo mês"
      >
        <ChevronRight className="h-4 w-4" strokeWidth={2.2} />
      </button>
    </div>
  );
}
