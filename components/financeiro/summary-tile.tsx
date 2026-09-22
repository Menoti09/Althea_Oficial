import { cn } from "@/lib/utils";

interface SummaryTileProps {
  label: string;
  value: string;
  tone: "positive" | "negative" | "neutral";
}

const TONE_CLASSES: Record<SummaryTileProps["tone"], string> = {
  positive: "text-green",
  negative: "text-red",
  neutral: "text-navy",
};

export function SummaryTile({ label, value, tone }: SummaryTileProps) {
  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-panel">
      <span className="text-sm font-medium text-neutral-500">{label}</span>
      <p className={cn("mt-2 text-2xl font-semibold", TONE_CLASSES[tone])}>
        {value}
      </p>
    </div>
  );
}
