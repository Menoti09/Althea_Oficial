"use client";

import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatCurrency, monthName } from "@/lib/format";
import { useLocale, useT } from "@/components/i18n/i18n-provider";
import type { RelatoriosChartPoint } from "@/lib/relatorios/get-relatorios-data";

interface RevenueExpenseLineChartProps {
  data: RelatoriosChartPoint[];
}

export function RevenueExpenseLineChart({ data: dados }: RevenueExpenseLineChartProps) {
  const t = useT().relatorios;
  const locale = useLocale();
  const LEGEND_LABELS: Record<string, string> = { receita: t.receita, despesa: t.despesa };
  const data = dados.map((ponto) => ({
    ...ponto,
    month: monthName(ponto.monthIndex, locale).slice(0, 3),
  }));

  return (
    <ResponsiveContainer width="100%" height={280}>
      <ComposedChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="fillReceitaRelatorios" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgb(var(--green))" stopOpacity={0.32} />
            <stop offset="100%" stopColor="rgb(var(--green))" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="rgb(var(--n-100))" />
        <XAxis
          dataKey="month"
          axisLine={false}
          tickLine={false}
          tick={{ fill: "rgb(var(--n-400))", fontSize: 12 }}
        />
        <YAxis
          axisLine={false}
          tickLine={false}
          tick={{ fill: "rgb(var(--n-400))", fontSize: 12 }}
          width={40}
          tickFormatter={(value) =>
            Number(value) >= 1000 ? `${Math.round(Number(value) / 1000)}k` : `${value}`
          }
        />
        <Tooltip
          cursor={{ stroke: "rgb(var(--navy))", strokeWidth: 1, strokeDasharray: "4 4" }}
          formatter={(value) => formatCurrency(Number(value))}
          contentStyle={{
            borderRadius: 10,
            border: "1px solid rgb(var(--n-200))",
            backgroundColor: "rgb(var(--card))",
            color: "rgb(var(--ink))",
            fontSize: 12,
            boxShadow: "0 12px 28px -12px rgba(16,24,38,0.22)",
          }}
        />
        <Legend
          iconType="circle"
          formatter={(value) => LEGEND_LABELS[value] ?? value}
          wrapperStyle={{ fontSize: 12 }}
        />
        <Area
          type="monotone"
          dataKey="receita"
          stroke="rgb(var(--green))"
          strokeWidth={3}
          fill="url(#fillReceitaRelatorios)"
          dot={false}
          activeDot={{ r: 5, strokeWidth: 2, stroke: "#fff" }}
        />
        <Line
          type="monotone"
          dataKey="despesa"
          stroke="rgb(var(--red))"
          strokeWidth={2.4}
          dot={false}
          activeDot={{ r: 4 }}
        />
      </ComposedChart>
    </ResponsiveContainer>
  );
}
