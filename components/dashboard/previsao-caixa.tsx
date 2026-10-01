import { CalendarCheck, Receipt, TrendingDown, TrendingUp, Wallet } from "lucide-react";
import type { PrevisaoContextData } from "@/types/ai-insights";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";
import { getMessages } from "@/lib/i18n/server";

interface PrevisaoCaixaProps {
  previsao: PrevisaoContextData;
  /** Versão ampliada, usada no módulo Previsão de caixa. */
  destaque?: boolean;
}

export function PrevisaoCaixa({ previsao, destaque = false }: PrevisaoCaixaProps) {
  const t = getMessages().dashboard.previsao;
  const projecaoPositiva = previsao.saldoProjetado30Dias >= 0;

  const linhas = [
    { rotulo: t.receitaConfirmada, valor: formatCurrency(previsao.receitaConfirmadaProximos30Dias), icon: Wallet, tint: "tint-green" },
    { rotulo: t.consultasConfirmadas, valor: String(previsao.quantidadeAgendamentosConfirmadosProximos30Dias), icon: CalendarCheck, tint: "tint-blue" },
    { rotulo: t.despesaMedia, valor: formatCurrency(previsao.mediaDespesaDiaria30d), icon: Receipt, tint: "tint-red" },
  ];

  const saldo = (
    <>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold text-white/70">{t.titulo}</p>
          <p className="mt-0.5 text-[11px] text-white/50">{t.sub}</p>
        </div>
        <div
          className={cn(
            "chip-tint flex h-9 w-9 items-center justify-center rounded-xl",
            projecaoPositiva ? "tint-green" : "tint-alert"
          )}
        >
          {projecaoPositiva ? (
            <TrendingUp className="h-[18px] w-[18px]" strokeWidth={2.2} />
          ) : (
            <TrendingDown className="h-[18px] w-[18px]" strokeWidth={2.2} />
          )}
        </div>
      </div>

      <p
        className={cn(
          "mt-3 font-extrabold tracking-tight tabular-nums",
          destaque ? "text-[44px] leading-tight" : "text-[30px]",
          projecaoPositiva ? "text-white" : "text-[#ff6b7a]"
        )}
      >
        {formatCurrency(previsao.saldoProjetado30Dias)}
      </p>
      <p className="mt-0.5 text-xs text-white/60">{t.saldoProjetado}</p>
    </>
  );

  if (destaque) {
    return (
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-5">
        <div className="hero-navy relative overflow-hidden rounded-[22px] p-7 text-white xl:col-span-2">
          {saldo}
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 xl:col-span-3 xl:grid-cols-1">
          {linhas.map(({ rotulo, valor, icon: Icon, tint }) => (
            <div key={rotulo} className={cn("glass-tint flex items-center gap-4 rounded-2xl p-5", tint)}>
              <div className="chip-tint flex h-11 w-11 shrink-0 items-center justify-center rounded-xl">
                <Icon className="h-5 w-5" strokeWidth={2.2} />
              </div>
              <div>
                <p className="text-xs font-semibold text-neutral-500">{rotulo}</p>
                <p className="mt-0.5 text-[22px] font-extrabold tracking-tight text-ink tabular-nums">{valor}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="hero-navy relative overflow-hidden rounded-2xl p-5 text-white">
      {saldo}
      <div className="mt-4 flex flex-col gap-2 border-t border-white/10 pt-3.5 text-xs">
        {linhas.map(({ rotulo, valor }) => (
          <div key={rotulo} className="flex items-center justify-between gap-3">
            <span className="text-white/60">{rotulo}</span>
            <span className="font-bold tabular-nums">{valor}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
