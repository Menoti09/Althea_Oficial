import type { LucideIcon } from "lucide-react";

interface KpiCardProps {
  label: string;
  value: string;
  icon: LucideIcon;
}

export function KpiCard({ label, value, icon: Icon }: KpiCardProps) {
  return (
    <div className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-neutral-500">{label}</span>
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy/5">
          <Icon className="h-4 w-4 text-navy" strokeWidth={2} />
        </div>
      </div>
      <p className="mt-3 text-2xl font-semibold text-navy">{value}</p>
    </div>
  );
}
