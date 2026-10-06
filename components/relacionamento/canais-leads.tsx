import { Megaphone } from "lucide-react";
import type { ResumoCanal } from "@/lib/relacionamento/canais";
import { formatCurrency } from "@/lib/format";
import { getMessages } from "@/lib/i18n/server";
import { rich } from "@/lib/i18n/rich";

/** Conversão de leads por canal de origem — fica em cima do funil de leads. */
export function CanaisLeads({ canais }: { canais: ResumoCanal[] }) {
  const { crm } = getMessages();
  const t = crm.canais;
  if (canais.length === 0) return null;

  const melhor = canais[0];

  return (
    <div className="glass-card overflow-hidden rounded-2xl shadow-panel">
      <div className="flex items-center gap-3 border-b border-neutral-100 px-5 py-4">
        <div className="chip-tint tint-blue flex h-9 w-9 shrink-0 items-center justify-center rounded-xl">
          <Megaphone className="h-[17px] w-[17px]" strokeWidth={2.2} />
        </div>
        <div>
          <h2 className="text-[15px] font-extrabold text-ink">{t.titulo}</h2>
          <p className="text-[12px] text-neutral-500">{t.sub}</p>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-neutral-100 text-xs font-medium uppercase tracking-wide text-neutral-400">
              <th className="px-5 py-3">{t.colunas.canal}</th>
              <th className="px-5 py-3 text-right">{t.colunas.leads}</th>
              <th className="px-5 py-3 text-right">{t.colunas.convertidos}</th>
              <th className="px-5 py-3 text-right">{t.colunas.conversao}</th>
              <th className="px-5 py-3 text-right">{t.colunas.valor}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {canais.map((canal) => (
              <tr key={canal.origem}>
                <td className="px-5 py-3 font-medium text-ink">{crm.origens[canal.origem]}</td>
                <td className="px-5 py-3 text-right tabular-nums text-neutral-600">{canal.leads}</td>
                <td className="px-5 py-3 text-right tabular-nums text-neutral-600">{canal.convertidos}</td>
                <td className="px-5 py-3 text-right font-semibold tabular-nums text-ink">
                  {canal.taxaConversao === null ? "—" : `${canal.taxaConversao.toFixed(0)}%`}
                </td>
                <td className="whitespace-nowrap px-5 py-3 text-right font-semibold tabular-nums text-green-ink">
                  {formatCurrency(canal.valorConvertido)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {melhor.convertidos > 0 && melhor.taxaConversao !== null && (
        <p className="border-t border-neutral-100 px-5 py-3 text-[12.5px] text-neutral-600">
          {rich(t.melhorCanal(crm.origens[melhor.origem], melhor.taxaConversao.toFixed(0)))}
        </p>
      )}
    </div>
  );
}
