import Link from "next/link";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/format";
import { custoProcedimento, margemLiquida } from "@/lib/calculos";
import { getMargemTom } from "@/lib/procedimentos/margem";
import { EditarProcedimentoButton } from "@/components/procedimentos/editar-procedimento-button";
import type { Procedimento } from "@/types/procedimento";

interface ClinicaCustoBase {
  custoFixoMensal: number | null;
  horasUteisMes: number | null;
}

interface ProcedimentosTableProps {
  procedimentos: Procedimento[];
  clinica: ClinicaCustoBase;
  /** Taxa efetiva média da maquininha (%), de lib/calculos#taxaEfetivaMedia.
   *  null quando a clínica ainda não configurou taxas de recebimento. */
  taxaEfetivaPercentual: number | null;
}

const TOM_CLASSES: Record<"green" | "amber" | "red", string> = {
  green: "bg-green/10 text-green",
  amber: "bg-amber/10 text-amber",
  red: "bg-red/10 text-red",
};

export function ProcedimentosTable({
  procedimentos,
  clinica,
  taxaEfetivaPercentual,
}: ProcedimentosTableProps) {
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
            <th className="px-5 py-3" />
          </tr>
        </thead>
        <tbody className="divide-y divide-neutral-100">
          {procedimentos.map((procedimento) => {
            const custo = custoProcedimento(
              {
                custo_material: procedimento.custoMaterial,
                custo_laboratorio: procedimento.custoLaboratorio,
                custo_hora_profissional: procedimento.custoHoraProfissional,
                duracao_minutos: procedimento.duracaoMinutos,
              },
              {
                custo_fixo_mensal: clinica.custoFixoMensal,
                horas_uteis_mes: clinica.horasUteisMes,
              }
            );

            const margemReal =
              custo !== null ? procedimento.precoVenda - custo.total : null;
            const margemPercentual =
              margemReal !== null && procedimento.precoVenda > 0
                ? (margemReal / procedimento.precoVenda) * 100
                : null;
            const tom = getMargemTom(margemPercentual);

            const liquida =
              custo !== null && taxaEfetivaPercentual !== null
                ? margemLiquida(
                    procedimento.precoVenda,
                    custo.total,
                    taxaEfetivaPercentual
                  )
                : null;

            return (
              <tr key={procedimento.id}>
                <td className="px-5 py-3 font-medium text-navy">
                  {procedimento.nome}
                </td>
                <td className="whitespace-nowrap px-5 py-3 text-right text-neutral-500">
                  {formatCurrency(procedimento.precoVenda)}
                </td>
                <td className="whitespace-nowrap px-5 py-3 text-right text-neutral-500">
                  {custo !== null ? (
                    <div className="flex flex-col items-end gap-0.5">
                      <span className="font-medium text-navy">
                        {formatCurrency(custo.total)}
                      </span>
                      <span className="text-xs text-neutral-400">
                        Mat {formatCurrency(custo.material)} · Lab{" "}
                        {formatCurrency(custo.laboratorio)} · Prof{" "}
                        {formatCurrency(custo.profissional)} · Overhead{" "}
                        {formatCurrency(custo.overhead)}
                      </span>
                    </div>
                  ) : (
                    "—"
                  )}
                </td>
                <td className="whitespace-nowrap px-5 py-3 text-right text-neutral-500">
                  {procedimento.duracaoMinutos} min
                </td>
                <td className="whitespace-nowrap px-5 py-3 text-right">
                  {margemReal !== null ? (
                    <div className="inline-flex flex-col items-end gap-1">
                      <span
                        className={cn(
                          "flex flex-col items-end gap-1 rounded-lg px-2 py-1.5",
                          TOM_CLASSES[tom]
                        )}
                      >
                        <span className="flex items-baseline gap-1.5">
                          <span className="text-[10px] font-medium uppercase tracking-wide opacity-70">
                            Bruta
                          </span>
                          <span className="text-sm font-semibold">
                            {formatCurrency(margemReal)}
                          </span>
                          <span className="text-xs font-medium">
                            {margemPercentual === null
                              ? "—"
                              : `${margemPercentual.toFixed(1)}%`}
                          </span>
                        </span>

                        <span className="flex items-baseline gap-1.5">
                          <span className="text-[10px] font-medium uppercase tracking-wide opacity-70">
                            Líquida
                          </span>
                          {liquida !== null ? (
                            <>
                              <span className="text-sm font-semibold">
                                {formatCurrency(liquida.lucro)}
                              </span>
                              <span className="text-xs font-medium">
                                {liquida.margemPercent === null
                                  ? "—"
                                  : `${liquida.margemPercent.toFixed(1)}%`}
                              </span>
                            </>
                          ) : (
                            <span className="text-xs font-medium opacity-70">—</span>
                          )}
                        </span>
                      </span>

                      {liquida !== null ? (
                        <span className="text-[11px] text-neutral-400">
                          -{formatCurrency(liquida.custoTaxa)} de taxa da maquininha
                        </span>
                      ) : (
                        <Link
                          href="/configuracoes"
                          className="text-[11px] font-medium text-amber hover:underline"
                        >
                          Configure as taxas de recebimento
                        </Link>
                      )}
                    </div>
                  ) : (
                    <Link
                      href="/configuracoes"
                      className="inline-block max-w-[240px] rounded-lg bg-amber/10 px-2 py-1 text-right text-xs font-medium text-amber hover:underline"
                    >
                      Configure o custo fixo da clínica para ver a margem real
                      deste procedimento.
                    </Link>
                  )}
                </td>
                <td className="whitespace-nowrap px-5 py-3 text-right">
                  <EditarProcedimentoButton procedimento={procedimento} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
