import { cn } from "@/lib/utils";
import { formatCurrency, formatDateBR } from "@/lib/format";
import { formatFormaPagamento } from "@/lib/financeiro/forma-pagamento";
import type { Lancamento } from "@/types/dashboard";

interface LancamentosTableProps {
  lancamentos: Lancamento[];
}

export function LancamentosTable({ lancamentos }: LancamentosTableProps) {
  if (lancamentos.length === 0) {
    return (
      <p className="px-5 py-10 text-center text-sm text-neutral-400">
        Nenhum lançamento cadastrado ainda.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-neutral-100 text-xs font-medium uppercase tracking-wide text-neutral-400">
            <th className="px-5 py-3">Data</th>
            <th className="px-5 py-3">Descrição</th>
            <th className="px-5 py-3">Categoria</th>
            <th className="px-5 py-3">Pagamento</th>
            <th className="px-5 py-3">Tipo</th>
            <th className="px-5 py-3 text-right">Valor</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-neutral-100">
          {lancamentos.map((lancamento) => (
            <tr key={lancamento.id}>
              <td className="whitespace-nowrap px-5 py-3 text-neutral-500">
                {formatDateBR(lancamento.data)}
              </td>
              <td className="px-5 py-3 font-medium text-navy">
                {lancamento.descricao || "—"}
              </td>
              <td className="px-5 py-3 text-neutral-500">{lancamento.categoria}</td>
              <td className="whitespace-nowrap px-5 py-3 text-neutral-500">
                {lancamento.tipo === "receita"
                  ? formatFormaPagamento(lancamento.formaPagamento, lancamento.parcelas)
                  : "—"}
              </td>
              <td className="px-5 py-3">
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-xs font-medium",
                    lancamento.tipo === "receita"
                      ? "bg-green/10 text-green"
                      : "bg-red/10 text-red"
                  )}
                >
                  {lancamento.tipo === "receita" ? "Receita" : "Despesa"}
                </span>
              </td>
              <td
                className={cn(
                  "whitespace-nowrap px-5 py-3 text-right font-semibold",
                  lancamento.tipo === "receita" ? "text-green" : "text-red"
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
