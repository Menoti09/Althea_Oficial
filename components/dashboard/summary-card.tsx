import { ArrowDownRight, ArrowUpRight, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatVariation } from "@/lib/format";
import { getMessages } from "@/lib/i18n/server";

interface SummaryCardProps {
  label: string;
  value: string;
  variation: number | null;
  icon: LucideIcon;
  /** Quando true, uma variação positiva é ruim (ex.: despesas subindo). */
  invert?: boolean;
  /** Cor do chip do ícone — puramente decorativo, não muda a lógica de bom/ruim. */
  tone?: "green" | "red" | "navy" | "amber";
}

const TONE_CLASSES: Record<NonNullable<SummaryCardProps["tone"]>, string> = {
  green: "bg-green/10 text-green-dark",
  red: "bg-red/10 text-red",
  navy: "bg-navy/[0.06] text-navy",
  amber: "bg-amber/10 text-amber",
};

export function SummaryCard({
  label,
  value,
  variation,
  icon: Icon,
  invert = false,
  tone = "navy",
}: SummaryCardProps) {
  const t = getMessages().dashboard;
  const isPositive = variation !== null && variation >= 0;
  const isGood = variation !== null && (invert ? variation <= 0 : variation >= 0);
  const colorClass = isGood ? "text-green-dark" : "text-red";

  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-panel">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-neutral-500">{label}</span>
        <div
          className={cn(
            "flex h-[34px] w-[34px] items-center justify-center rounded-[10px]",
            TONE_CLASSES[tone]
          )}
        >
          <Icon className="h-4 w-4" strokeWidth={2.2} />
        </div>
      </div>

      <p className="mt-2.5 text-[23px] font-extrabold tracking-tight text-navy tabular-nums">
        {value}
      </p>

      <div className="mt-1.5 flex items-center gap-1 text-xs font-bold">
        {variation === null ? (
          <span className="font-medium text-neutral-400">{t.semComparativo}</span>
        ) : (
          <>
            {isPositive ? (
              <ArrowUpRight className={cn("h-[11px] w-[11px]", colorClass)} strokeWidth={2.6} />
            ) : (
              <ArrowDownRight className={cn("h-[11px] w-[11px]", colorClass)} strokeWidth={2.6} />
            )}
            <span className={colorClass}>{formatVariation(variation)}</span>
            <span className="font-medium text-neutral-400">{t.vsMesAnterior}</span>
          </>
        )}
      </div>
    </div>
  );
}
