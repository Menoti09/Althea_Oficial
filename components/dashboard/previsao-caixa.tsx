import { TrendingUp, TrendingDown } from "lucide-react";
import type { PrevisaoContextData } from "@/types/ai-insights";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";

export function PrevisaoCaixa({ previsao }: { previsao: PrevisaoContextData }) {
  const projecaoPositiva = previsao.saldoProjetado30Dias >= 0;

  return (
    <div className="rounded-2xl bg-navy p-5 text-white shadow-panel-lg">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold text-white/60">Previsão de Caixa · 30 dias</p>
          <p className="mt-0.5 text-[11px] text-white/40">Com base na agenda confirmada</p>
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
      <p className="mt-0.5 text-xs text-white/50">saldo projetado ao fim do período</p>

      <div className="mt-4 flex flex-col gap-2 border-t border-white/10 pt-3.5 text-xs">
        <div className="flex items-center justify-between">
          <span className="text-white/55">Receita de consultas já confirmadas</span>
          <span className="font-bold">{formatCurrency(previsao.receitaConfirmadaProximos30Dias)}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-white/55">Consultas confirmadas no período</span>
          <span className="font-bold">
            {previsao.quantidadeAgendamentosConfirmadosProximos30Dias}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-white/55">Despesa média diária (últimos 30d)</span>
          <span className="font-bold">{formatCurrency(previsao.mediaDespesaDiaria30d)}</span>
        </div>
      </div>
    </div>
  );
}
