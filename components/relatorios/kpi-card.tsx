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
  green: "bg-green/10 text-green-dark",
  red: "bg-red/10 text-red",
  navy: "bg-navy/[0.06] text-navy",
  amber: "bg-amber/10 text-amber",
};

export function KpiCard({ label, value, icon: Icon, tone = "navy" }: KpiCardProps) {
  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-panel">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-neutral-500">{label}</span>
        <div
          className={cn(
            "flex h-9 w-9 items-center justify-center rounded-[10px]",
            TONE_CLASSES[tone]
          )}
        >
          <Icon className="h-4 w-4" strokeWidth={2.2} />
        </div>
      </div>
      <p className="mt-2.5 text-[23px] font-extrabold tracking-tight text-navy tabular-nums">
        {value}
      </p>
    </div>
  );
}
