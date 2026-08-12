"use client";

import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { formatCurrency } from "@/lib/format";
import type { RelatoriosCategoriaTotal } from "@/lib/relatorios/get-relatorios-data";

interface CategoriaPieChartProps {
  data: RelatoriosCategoriaTotal[];
}

const COLORS = [
  "rgb(var(--green))",
  "rgb(var(--navy))",
  "rgb(var(--amber))",
  "rgb(var(--red))",
  "#94A3B8",
  "#CBD5E1",
];

export function CategoriaPieChart({ data }: CategoriaPieChartProps) {
  if (data.length === 0) {
    return (
      <div className="flex h-[280px] items-center justify-center text-center text-sm text-neutral-400">
        Sem receita no período.
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={280}>
      <PieChart>
        <Pie
          data={data}
          dataKey="total"
          nameKey="categoria"
          innerRadius={55}
          outerRadius={90}
          paddingAngle={2}
        >
          {data.map((entry, index) => (
            <Cell key={entry.categoria} fill={COLORS[index % COLORS.length]} />
          ))}
        </Pie>
        <Tooltip
          formatter={(value) => formatCurrency(Number(value))}
          contentStyle={{
            borderRadius: 8,
            border: "1px solid #E5E7EB",
            fontSize: 12,
          }}
        />
        <Legend wrapperStyle={{ fontSize: 12 }} />
      </PieChart>
    </ResponsiveContainer>
  );
}
