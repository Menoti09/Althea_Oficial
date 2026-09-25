import { TrendingUp, TrendingDown } from "lucide-react";
import type { PrevisaoContextData } from "@/types/ai-insights";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";
import { getMessages } from "@/lib/i18n/server";

export function PrevisaoCaixa({ previsao }: { previsao: PrevisaoContextData }) {
  const t = getMessages().dashboard.previsao;
  const projecaoPositiva = previsao.saldoProjetado30Dias >= 0;

  return (
    <div className="rounded-2xl bg-navy p-5 text-white shadow-panel-lg">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold text-white/60">{t.titulo}</p>
          <p className="mt-0.5 text-[11px] text-white/40">{t.sub}</p>
        </div>
        {projecaoPositiva ? (
          <TrendingUp className="h-[18px] w-[18px] text-[#8be6bd]" strokeWidth={2} />
        ) : (
          <TrendingDown className="h-[18px] w-[18px] text-red" strokeWidth={2} />
        )}
      </div>

      <p
        className={cn(
          "mt-3 text-[30px] font-extrabold tracking-tight tabular-nums",
          !projecaoPositiva && "text-red"
        )}
      >
        {formatCurrency(previsao.saldoProjetado30Dias)}
      </p>
      <p className="mt-0.5 text-xs text-white/50">{t.saldoProjetado}</p>

      <div className="mt-4 flex flex-col gap-2 border-t border-white/10 pt-3.5 text-xs">
        <div className="flex items-center justify-between">
          <span className="text-white/55">{t.receitaConfirmada}</span>
          <span className="font-bold">{formatCurrency(previsao.receitaConfirmadaProximos30Dias)}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-white/55">{t.consultasConfirmadas}</span>
          <span className="font-bold">
            {previsao.quantidadeAgendamentosConfirmadosProximos30Dias}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-white/55">{t.despesaMedia}</span>
          <span className="font-bold">{formatCurrency(previsao.mediaDespesaDiaria30d)}</span>
        </div>
      </div>
    </div>
  );
}
