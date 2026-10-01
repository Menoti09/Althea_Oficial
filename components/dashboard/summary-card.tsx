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
  green: "tint-green",
  red: "tint-red",
  navy: "tint-blue",
  amber: "tint-amber",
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
  const colorClass = isGood ? "text-green-ink" : "text-red";

  return (
    <div className={cn("glass-tint rounded-2xl p-5", TONE_CLASSES[tone])}>
      <div className="flex items-center justify-between">
        <span className="text-[13px] font-semibold text-neutral-600">{label}</span>
        <div className="chip-tint flex h-10 w-10 items-center justify-center rounded-xl">
          <Icon className="h-[18px] w-[18px]" strokeWidth={2.2} />
        </div>
      </div>

      <p className="mt-2 whitespace-nowrap text-[24px] font-extrabold tracking-tight text-ink tabular-nums 2xl:text-[28px]">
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
