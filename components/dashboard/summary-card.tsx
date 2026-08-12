import { ArrowDownRight, ArrowUpRight, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatVariation } from "@/lib/format";

interface SummaryCardProps {
  label: string;
  value: string;
  variation: number | null;
  icon: LucideIcon;
  /** Quando true, uma variação positiva é ruim (ex.: despesas subindo). */
  invert?: boolean;
}

export function SummaryCard({
  label,
  value,
  variation,
  icon: Icon,
  invert = false,
}: SummaryCardProps) {
  const isPositive = variation !== null && variation >= 0;
  const isGood = variation !== null && (invert ? variation <= 0 : variation >= 0);
  const colorClass = isGood ? "text-green" : "text-red";

  return (
    <div className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-neutral-500">{label}</span>
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy/5">
          <Icon className="h-4 w-4 text-navy" strokeWidth={2} />
        </div>
      </div>

      <p className="mt-3 text-2xl font-semibold text-navy">{value}</p>

      <div className="mt-2 flex items-center gap-1 text-xs font-medium">
        {variation === null ? (
          <span className="text-neutral-400">Sem comparativo do mês anterior</span>
        ) : (
          <>
            {isPositive ? (
              <ArrowUpRight className={cn("h-3.5 w-3.5", colorClass)} />
            ) : (
              <ArrowDownRight className={cn("h-3.5 w-3.5", colorClass)} />
            )}
            <span className={colorClass}>{formatVariation(variation)}</span>
            <span className="text-neutral-400">vs mês anterior</span>
          </>
        )}
      </div>
    </div>
  );
}
