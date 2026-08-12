"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { MonthlyTotal } from "@/types/dashboard";
import { formatCurrency } from "@/lib/format";

interface RevenueExpenseChartProps {
  data: MonthlyTotal[];
}

const LEGEND_LABELS: Record<string, string> = {
  receita: "Receita",
  despesa: "Despesa",
};

export function RevenueExpenseChart({ data }: RevenueExpenseChartProps) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={data} barGap={6}>
        <CartesianGrid vertical={false} stroke="#EEF0F2" />
        <XAxis
          dataKey="month"
          axisLine={false}
          tickLine={false}
          tick={{ fill: "#8A94A6", fontSize: 12 }}
        />
        <YAxis
          axisLine={false}
          tickLine={false}
          tick={{ fill: "#8A94A6", fontSize: 12 }}
          width={40}
          tickFormatter={(value) =>
            Number(value) >= 1000 ? `${Math.round(Number(value) / 1000)}k` : `${value}`
          }
        />
        <Tooltip
          cursor={{ fill: "rgb(var(--surface))" }}
          formatter={(value) => formatCurrency(Number(value))}
          contentStyle={{
            borderRadius: 8,
            border: "1px solid #E5E7EB",
            fontSize: 12,
          }}
        />
        <Legend
          iconType="circle"
          formatter={(value) => LEGEND_LABELS[value] ?? value}
          wrapperStyle={{ fontSize: 12 }}
        />
        <Bar dataKey="receita" fill="rgb(var(--green))" radius={[4, 4, 0, 0]} />
        <Bar dataKey="despesa" fill="rgb(var(--red))" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
