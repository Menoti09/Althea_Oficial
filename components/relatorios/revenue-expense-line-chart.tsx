"use client";

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatCurrency } from "@/lib/format";
import type { RelatoriosChartPoint } from "@/lib/relatorios/get-relatorios-data";

interface RevenueExpenseLineChartProps {
  data: RelatoriosChartPoint[];
}

const LEGEND_LABELS: Record<string, string> = {
  receita: "Receita",
  despesa: "Despesa",
};

export function RevenueExpenseLineChart({ data }: RevenueExpenseLineChartProps) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <LineChart data={data}>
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
        <Line
          type="monotone"
          dataKey="receita"
          stroke="rgb(var(--green))"
          strokeWidth={2}
          dot={{ r: 3 }}
        />
        <Line
          type="monotone"
          dataKey="despesa"
          stroke="rgb(var(--red))"
          strokeWidth={2}
          dot={{ r: 3 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
