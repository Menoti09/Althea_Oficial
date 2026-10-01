import { cn } from "@/lib/utils";
import { formatCurrency, formatDateBR } from "@/lib/format";
import type { Lancamento } from "@/types/dashboard";
import { getMessages } from "@/lib/i18n/server";

interface LancamentosTableProps {
  lancamentos: Lancamento[];
}

export function LancamentosTable({ lancamentos }: LancamentosTableProps) {
  const t = getMessages().financeiro;
  if (lancamentos.length === 0) {
    return (
      <p className="px-5 py-10 text-center text-sm text-neutral-400">
        {t.semLancamentos}
      </p>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-neutral-100 text-xs font-medium uppercase tracking-wide text-neutral-400">
            <th className="px-5 py-3">{t.colunas.data}</th>
            <th className="px-5 py-3">{t.colunas.descricao}</th>
            <th className="px-5 py-3">{t.colunas.categoria}</th>
            <th className="px-5 py-3">{t.colunas.pagamento}</th>
            <th className="px-5 py-3">{t.colunas.tipo}</th>
            <th className="px-5 py-3 text-right">{t.colunas.valor}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-neutral-100">
          {lancamentos.map((lancamento) => (
            <tr key={lancamento.id}>
              <td className="whitespace-nowrap px-5 py-3 text-neutral-500">
                {formatDateBR(lancamento.data)}
              </td>
              <td className="px-5 py-3 font-medium text-ink">
                {lancamento.descricao || "—"}
              </td>
              <td className="px-5 py-3 text-neutral-500">{t.categoria(lancamento.categoria)}</td>
              <td className="whitespace-nowrap px-5 py-3 text-neutral-500">
                {lancamento.tipo === "receita"
                  ? lancamento.formaPagamento === null
                    ? "—"
                    : lancamento.formaPagamento === "credito_parcelado" && lancamento.parcelas !== null
                      ? t.creditoParcelas(lancamento.parcelas)
                      : t.formas[lancamento.formaPagamento]
                  : "—"}
              </td>
              <td className="px-5 py-3">
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-xs font-medium",
                    lancamento.tipo === "receita"
                      ? "bg-green/10 text-green-ink"
                      : "bg-red/10 text-red"
                  )}
                >
                  {lancamento.tipo === "receita" ? t.receita : t.despesa}
                </span>
              </td>
              <td
                className={cn(
                  "whitespace-nowrap px-5 py-3 text-right font-semibold",
                  lancamento.tipo === "receita" ? "text-green-ink" : "text-red"
                )}
              >
                {lancamento.tipo === "receita" ? "+" : "-"}
                {formatCurrency(lancamento.valor)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
