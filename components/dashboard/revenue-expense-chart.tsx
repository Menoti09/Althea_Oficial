"use client";

import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { MonthlyTotal } from "@/types/dashboard";
import { formatCurrency, monthName } from "@/lib/format";
import { useLocale, useT } from "@/components/i18n/i18n-provider";

interface RevenueExpenseChartProps {
  data: MonthlyTotal[];
}

export function RevenueExpenseChart({ data }: RevenueExpenseChartProps) {
  const t = useT().dashboard;
  const locale = useLocale();
  const legendas: Record<string, string> = { receita: t.receita, despesa: t.despesa };
  const pontos = data.map((ponto) => ({
    ...ponto,
    month: monthName(ponto.monthIndex, locale).slice(0, 3),
  }));

  return (
    <ResponsiveContainer width="100%" height={300}>
      <ComposedChart data={pontos} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="fillReceita" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgb(var(--green))" stopOpacity={0.38} />
            <stop offset="100%" stopColor="rgb(var(--green))" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="fillDespesa" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgb(var(--red))" stopOpacity={0.26} />
            <stop offset="100%" stopColor="rgb(var(--red))" stopOpacity={0} />
          </linearGradient>
          <filter id="brilhoLinha" x="-10%" y="-40%" width="120%" height="180%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <CartesianGrid vertical={false} stroke="rgb(var(--n-200))" strokeOpacity={0.6} />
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
          cursor={{ stroke: "rgb(var(--n-400))", strokeWidth: 1, strokeDasharray: "4 4" }}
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
          formatter={(value) => legendas[value] ?? value}
          wrapperStyle={{ fontSize: 12 }}
        />
        <Area
          type="monotone"
          dataKey="receita"
          stroke="rgb(var(--green))"
          strokeWidth={3}
          fill="url(#fillReceita)"
          filter="url(#brilhoLinha)"
          dot={{ r: 4, strokeWidth: 2, stroke: "rgb(var(--card))", fill: "rgb(var(--green))" }}
          activeDot={{ r: 6, strokeWidth: 2, stroke: "rgb(var(--card))" }}
        />
        <Area
          type="monotone"
          dataKey="despesa"
          stroke="rgb(var(--red))"
          strokeWidth={2.6}
          fill="url(#fillDespesa)"
          filter="url(#brilhoLinha)"
          dot={{ r: 4, strokeWidth: 2, stroke: "rgb(var(--card))", fill: "rgb(var(--red))" }}
          activeDot={{ r: 6, strokeWidth: 2, stroke: "rgb(var(--card))" }}
        />
      </ComposedChart>
    </ResponsiveContainer>
  );
}
