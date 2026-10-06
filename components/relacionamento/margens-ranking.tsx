import { QUADRANTES, type ProcedimentoMargem, type Quadrante, type ResultadoMargens } from "@/lib/relacionamento/margens";
import { getMargemTom, MARGEM_SAUDAVEL_PERCENT } from "@/lib/procedimentos/margem";
import { formatCurrency } from "@/lib/format";
import { getMessages } from "@/lib/i18n/server";
import { cn } from "@/lib/utils";

const TOM_MARGEM: Record<"green" | "amber" | "red", string> = {
  green: "bg-green/10 text-green-ink",
  amber: "bg-amber/10 text-amber",
  red: "bg-red/10 text-red",
};

const TOM_QUADRANTE: Record<Quadrante, string> = {
  carroChefe: "tint-green",
  promover: "tint-blue",
  revisarPreco: "tint-alert",
  avaliar: "tint-amber",
};

function percentual(valor: number | null): string {
  return valor === null ? "—" : `${valor.toFixed(1)}%`;
}

function TabelaMargens({ titulo, subtitulo, lista }: { titulo: string; subtitulo: string; lista: ProcedimentoMargem[] }) {
  const t = getMessages().crm.margens;
  return (
    <div className="glass-card overflow-hidden rounded-2xl shadow-panel">
      <div className="border-b border-neutral-100 px-5 py-4">
        <h2 className="text-[15px] font-extrabold text-ink">{titulo}</h2>
        <p className="mt-0.5 text-[12px] text-neutral-500">{subtitulo}</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-neutral-100 text-xs font-medium uppercase tracking-wide text-neutral-400">
              <th className="px-5 py-3">{t.colunas.procedimento}</th>
              <th className="px-5 py-3 text-right">{t.colunas.margem}</th>
              <th className="px-5 py-3 text-right">{t.colunas.lucro}</th>
              <th className="px-5 py-3 text-right">{t.colunas.atendimentos}</th>
              <th className="px-5 py-3 text-right">{t.colunas.lucroPeriodo}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {lista.map((p) => (
              <tr key={p.id}>
                <td className="px-5 py-3">
                  <span className="font-medium text-ink">{p.nome}</span>
                  <span className="block text-[11.5px] text-neutral-400">
                    {t.colunas.preco}: {formatCurrency(p.precoVenda)}
                  </span>
                </td>
                <td className="whitespace-nowrap px-5 py-3 text-right">
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[12px] font-bold tabular-nums",
                      TOM_MARGEM[getMargemTom(p.margemPercent)]
                    )}
                  >
                    {percentual(p.margemPercent)}
                  </span>
                </td>
                <td
                  className={cn(
                    "whitespace-nowrap px-5 py-3 text-right font-semibold tabular-nums",
                    p.lucroPorAtendimento >= 0 ? "text-ink" : "text-red"
                  )}
                >
                  {formatCurrency(p.lucroPorAtendimento)}
                </td>
                <td className="px-5 py-3 text-right tabular-nums text-neutral-600">{p.atendimentos}</td>
                <td
                  className={cn(
                    "whitespace-nowrap px-5 py-3 text-right font-semibold tabular-nums",
                    p.lucroPeriodo >= 0 ? "text-green-ink" : "text-red"
                  )}
                >
                  {formatCurrency(p.lucroPeriodo)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function MargensRanking({ resultado }: { resultado: ResultadoMargens }) {
  const t = getMessages().crm.margens;

  return (
    <div className="flex flex-col gap-5">
      {resultado.semCusto > 0 && <p className="text-[12.5px] text-neutral-500">{t.semCusto(resultado.semCusto)}</p>}

      <div className="grid grid-cols-1 gap-5 2xl:grid-cols-2">
        <TabelaMargens titulo={t.maioresTitulo} subtitulo={t.maioresSub} lista={resultado.maiores} />
        {resultado.menores.length > 0 && (
          <TabelaMargens titulo={t.menoresTitulo} subtitulo={t.menoresSub} lista={resultado.menores} />
        )}
      </div>

      <div className="glass-card rounded-2xl p-5 shadow-panel">
        <h2 className="text-[15px] font-extrabold text-ink">{t.quadrantesTitulo}</h2>
        <p className="mt-0.5 text-[12px] text-neutral-500">{t.criterio(MARGEM_SAUDAVEL_PERCENT)}</p>
        <ul className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          {QUADRANTES.map((quadrante) => {
            const texto = t.quadrantes[quadrante];
            const doQuadrante = resultado.procedimentos.filter((p) => p.quadrante === quadrante);
            return (
              <li key={quadrante} className={cn("glass-tint flex flex-col gap-1.5 rounded-xl p-4", TOM_QUADRANTE[quadrante])}>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[14px] font-extrabold text-ink">{texto.nome}</span>
                  <span className="chip-tint rounded-full px-2.5 py-0.5 text-[11px] font-bold tabular-nums">
                    {doQuadrante.length}
                  </span>
                </div>
                <p className="text-[12.5px] text-neutral-600">{texto.descricao}</p>
                <p className="text-[12.5px] text-neutral-700">
                  <b>{getMessages().crm.clientes.acao}</b> {texto.acao}
                </p>
                <p className="mt-1 text-[12.5px] font-semibold text-ink">
                  {doQuadrante.length > 0 ? doQuadrante.map((p) => p.nome).join(" · ") : t.nenhum}
                </p>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
