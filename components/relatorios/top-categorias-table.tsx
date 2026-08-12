import { formatCurrency } from "@/lib/format";
import type { RelatoriosCategoriaTotal } from "@/lib/relatorios/get-relatorios-data";

interface TopCategoriasTableProps {
  data: RelatoriosCategoriaTotal[];
  totalReceita: number;
}

export function TopCategoriasTable({ data, totalReceita }: TopCategoriasTableProps) {
  if (data.length === 0) {
    return (
      <p className="px-5 py-10 text-center text-sm text-neutral-400">
        Nenhuma receita registrada no período.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-neutral-100 text-xs font-medium uppercase tracking-wide text-neutral-400">
            <th className="px-5 py-3">Categoria</th>
            <th className="px-5 py-3 text-right">Receita</th>
            <th className="px-5 py-3 text-right">% do total</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-neutral-100">
          {data.map((item) => (
            <tr key={item.categoria}>
              <td className="px-5 py-3 font-medium text-navy">{item.categoria}</td>
              <td className="whitespace-nowrap px-5 py-3 text-right font-semibold text-green">
                {formatCurrency(item.total)}
              </td>
              <td className="whitespace-nowrap px-5 py-3 text-right text-neutral-500">
                {totalReceita > 0
                  ? `${((item.total / totalReceita) * 100).toFixed(1)}%`
                  : "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
