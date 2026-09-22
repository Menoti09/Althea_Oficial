import { formatCurrency } from "@/lib/format";
import { FORMA_PAGAMENTO_LABELS } from "@/lib/financeiro/forma-pagamento";
import type { MixRecebimento } from "@/lib/lancamentos/agregacoes";
import type { FormaPagamento } from "@/types/dashboard";

interface MixRecebimentoCardProps {
  mix: MixRecebimento;
}

export function MixRecebimentoCard({ mix }: MixRecebimentoCardProps) {
  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-panel">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-navy">
          Mix de recebimento do mês (real)
        </h2>
        <span className="text-xs text-neutral-400">
          Calculado sobre {mix.qtdComForma} de {mix.qtdTotal} lançamentos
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
              {FORMA_PAGAMENTO_LABELS[modalidade.formaPagamento as FormaPagamento] ??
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
