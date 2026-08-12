import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/format";
import {
  calcularCustoTotal,
  calcularMargemPercentual,
  calcularMargemReal,
  getMargemTom,
} from "@/lib/procedimentos/margem";
import type { Procedimento } from "@/types/procedimento";

interface ProcedimentosTableProps {
  procedimentos: Procedimento[];
}

const TOM_CLASSES: Record<"green" | "amber" | "red", string> = {
  green: "bg-green/10 text-green",
  amber: "bg-amber/10 text-amber",
  red: "bg-red/10 text-red",
};

export function ProcedimentosTable({ procedimentos }: ProcedimentosTableProps) {
  if (procedimentos.length === 0) {
    return (
      <p className="px-5 py-10 text-center text-sm text-neutral-400">
        Nenhum procedimento cadastrado ainda.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-neutral-100 text-xs font-medium uppercase tracking-wide text-neutral-400">
            <th className="px-5 py-3">Nome</th>
            <th className="px-5 py-3 text-right">Preço de venda</th>
            <th className="px-5 py-3 text-right">Custo total</th>
            <th className="px-5 py-3 text-right">Duração</th>
            <th className="px-5 py-3 text-right">Margem</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-neutral-100">
          {procedimentos.map((procedimento) => {
            const custoTotal = calcularCustoTotal(procedimento);
            const margemReal = calcularMargemReal(procedimento);
            const margemPercentual = calcularMargemPercentual(procedimento);
            const tom = getMargemTom(margemPercentual);

            return (
              <tr key={procedimento.id}>
                <td className="px-5 py-3 font-medium text-navy">
                  {procedimento.nome}
                </td>
                <td className="whitespace-nowrap px-5 py-3 text-right text-neutral-500">
                  {formatCurrency(procedimento.precoVenda)}
                </td>
                <td className="whitespace-nowrap px-5 py-3 text-right text-neutral-500">
                  {formatCurrency(custoTotal)}
                </td>
                <td className="whitespace-nowrap px-5 py-3 text-right text-neutral-500">
                  {procedimento.duracaoMinutos} min
                </td>
                <td className="whitespace-nowrap px-5 py-3 text-right">
                  <span
                    className={cn(
                      "inline-flex flex-col items-end rounded-lg px-2 py-1",
                      TOM_CLASSES[tom]
                    )}
                  >
                    <span className="text-sm font-semibold">
                      {formatCurrency(margemReal)}
                    </span>
                    <span className="text-xs font-medium">
                      {margemPercentual === null
                        ? "—"
                        : `${margemPercentual.toFixed(1)}%`}
                    </span>
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
