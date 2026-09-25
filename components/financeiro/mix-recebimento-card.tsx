import { formatCurrency } from "@/lib/format";
import { getMessages } from "@/lib/i18n/server";
import type { MixRecebimento } from "@/lib/lancamentos/agregacoes";
import type { FormaPagamento } from "@/types/dashboard";

interface MixRecebimentoCardProps {
  mix: MixRecebimento;
}

export function MixRecebimentoCard({ mix }: MixRecebimentoCardProps) {
  const t = getMessages().financeiro;
  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-panel">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-navy">
          {t.mix}
        </h2>
        <span className="text-xs text-neutral-400">
          {t.mixBase(mix.qtdComForma, mix.qtdTotal)}
        </span>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {mix.modalidades.map((modalidade) => (
          <div
            key={modalidade.formaPagamento}
            className="flex items-baseline gap-1.5 rounded-lg bg-neutral-50 px-3 py-2"
          >
            <span className="text-sm font-semibold text-navy">
              {modalidade.percentual.toFixed(1)}%
            </span>
            <span className="text-xs text-neutral-500">
              {t.formas[modalidade.formaPagamento as FormaPagamento] ??
                modalidade.formaPagamento}
            </span>
            <span className="text-xs text-neutral-400">
              ({formatCurrency(modalidade.total)})
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
