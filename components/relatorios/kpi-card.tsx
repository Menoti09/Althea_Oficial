import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface KpiCardProps {
  label: string;
  value: string;
  icon: LucideIcon;
  /** Cor do chip do ícone — mesmo padrão do SummaryCard, puramente decorativo. */
  tone?: "green" | "red" | "navy" | "amber";
}

const TONE_CLASSES: Record<NonNullable<KpiCardProps["tone"]>, string> = {
  green: "tint-green",
  red: "tint-red",
  navy: "tint-blue",
  amber: "tint-amber",
};

export function KpiCard({ label, value, icon: Icon, tone = "navy" }: KpiCardProps) {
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
    </div>
  );
}
