import type { Lancamento } from "@/types/dashboard";
import { cn } from "@/lib/utils";
import { formatCurrency, formatShortDateBR } from "@/lib/format";
import { getMessages } from "@/lib/i18n/server";

interface RecentTransactionsProps {
  lancamentos: Lancamento[];
}

export function RecentTransactions({ lancamentos }: RecentTransactionsProps) {
  const t = getMessages().dashboard;
  if (lancamentos.length === 0) {
    return (
      <p className="py-6 text-center text-sm text-neutral-400">
        {t.semLancamentos}
      </p>
    );
  }

  return (
    <ul className="divide-y divide-neutral-100">
      {lancamentos.map((lancamento) => (
        <li
          key={lancamento.id}
          className="flex items-center justify-between gap-3 py-3"
        >
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-ink">
              {lancamento.descricao || lancamento.categoria}
            </p>
            <p className="text-xs text-neutral-400">
              {lancamento.categoria} · {formatShortDateBR(lancamento.data)}
            </p>
          </div>
          <span
            className={cn(
              "shrink-0 text-sm font-semibold",
              lancamento.tipo === "receita" ? "text-green-ink" : "text-red"
            )}
          >
            {lancamento.tipo === "receita" ? "+" : "-"}
            {formatCurrency(lancamento.valor)}
          </span>
        </li>
      ))}
    </ul>
  );
}
