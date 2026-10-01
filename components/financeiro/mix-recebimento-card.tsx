import { formatCurrency } from "@/lib/format";
import { getLocale, getMessages } from "@/lib/i18n/server";
import type { MixRecebimento } from "@/lib/lancamentos/agregacoes";
import type { FormaPagamento } from "@/types/dashboard";
import { cn } from "@/lib/utils";

interface MixRecebimentoCardProps {
  mix: MixRecebimento;
  /** Versão ampliada, usada no módulo Recebimentos. */
  destaque?: boolean;
}

const TINT_POR_FORMA: Record<string, string> = {
  dinheiro_pix: "tint-green",
  debito: "tint-blue",
  credito_vista: "tint-amber",
  credito_parcelado: "tint-red",
};

export function MixRecebimentoCard({ mix, destaque = false }: MixRecebimentoCardProps) {
  const t = getMessages().financeiro;
  const decimal = getLocale() === "en" ? "." : ",";
  const pct = (valor: number) => `${valor.toFixed(1).replace(".", decimal)}%`;
  const semForma = mix.qtdTotal - mix.qtdComForma;

  return (
    <div className={cn("glass-card rounded-2xl shadow-panel", destaque ? "p-6" : "p-5")}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className={cn("font-extrabold text-ink", destaque ? "text-[15px]" : "text-sm")}>{t.mix}</h2>
        <span className="text-xs text-neutral-400">{t.mixBase(mix.qtdComForma, mix.qtdTotal)}</span>
      </div>

      {destaque && (
        <div className="mt-5 flex h-3 overflow-hidden rounded-full bg-ink/[0.08]">
          {mix.modalidades.map((modalidade) => (
            <div
              key={modalidade.formaPagamento}
              title={`${t.formas[modalidade.formaPagamento as FormaPagamento] ?? modalidade.formaPagamento}: ${pct(modalidade.percentual)}`}
              className={cn(
                "h-full bg-[rgb(var(--tint))] shadow-[0_0_12px_rgb(var(--tint)/0.6)] first:rounded-l-full last:rounded-r-full",
                TINT_POR_FORMA[modalidade.formaPagamento] ?? "tint-blue"
              )}
              style={{ width: `${modalidade.percentual}%` }}
            />
          ))}
        </div>
      )}

      <div className="mt-4 grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3">
        {mix.modalidades.map((modalidade) => (
          <div
            key={modalidade.formaPagamento}
            className={cn(
              "glass-tint rounded-xl",
              TINT_POR_FORMA[modalidade.formaPagamento] ?? "tint-blue",
              destaque ? "p-5" : "p-3.5"
            )}
          >
            <p className="text-xs font-semibold text-neutral-500">
              {t.formas[modalidade.formaPagamento as FormaPagamento] ?? modalidade.formaPagamento}
            </p>
            <p
              className={cn(
                "mt-1 font-extrabold tracking-tight text-ink tabular-nums",
                destaque ? "text-[30px]" : "text-xl"
              )}
            >
              {pct(modalidade.percentual)}
            </p>
            <p className="text-xs font-medium text-neutral-500 tabular-nums">{formatCurrency(modalidade.total)}</p>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-ink/[0.08]">
              <div
                className="h-full rounded-full bg-[rgb(var(--tint))] shadow-[0_0_10px_rgb(var(--tint)/0.7)]"
                style={{ width: `${Math.min(100, modalidade.percentual)}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      {destaque && semForma > 0 && (
        <p className="mt-4 text-xs text-neutral-400">{t.semForma(semForma)}</p>
      )}
    </div>
  );
}
