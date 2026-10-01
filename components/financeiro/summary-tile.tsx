import { cn } from "@/lib/utils";

interface SummaryTileProps {
  label: string;
  value: string;
  tone: "positive" | "negative" | "neutral";
}

const TINT: Record<SummaryTileProps["tone"], string> = {
  positive: "tint-green",
  negative: "tint-red",
  neutral: "tint-blue",
};

const TEXTO: Record<SummaryTileProps["tone"], string> = {
  positive: "text-green-ink",
  negative: "text-red",
  neutral: "text-ink",
};

export function SummaryTile({ label, value, tone }: SummaryTileProps) {
  return (
    <div className={cn("glass-tint rounded-2xl p-5", TINT[tone])}>
      <span className="text-[13px] font-semibold text-neutral-500">{label}</span>
      <p className={cn("mt-2 text-[26px] font-extrabold tracking-tight tabular-nums", TEXTO[tone])}>{value}</p>
    </div>
  );
}
