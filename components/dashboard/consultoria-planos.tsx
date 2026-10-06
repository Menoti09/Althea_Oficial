import Link from "next/link";
import { ArrowRight, CheckCircle2, ClipboardList, Lightbulb } from "lucide-react";
import type { DestinoPlano, PlanoAcao } from "@/lib/consultoria/plano-acao";
import { getMessages } from "@/lib/i18n/server";
import { rich } from "@/lib/i18n/rich";
import { cn } from "@/lib/utils";

interface ConsultoriaPlanosProps {
  planos: PlanoAcao[];
  /** Destinos que o perfil pode abrir — sem acesso, o atalho não aparece. */
  destinosLiberados: Record<DestinoPlano, boolean>;
  temProcedimentosConfigurados: boolean;
}

const ROTA_DESTINO: Record<DestinoPlano, string> = {
  procedimentos: "/procedimentos",
  convenios: "/configuracoes?modulo=convenios",
  custos: "/configuracoes",
  financeiro: "/financeiro",
};

export function ConsultoriaPlanos({ planos, destinosLiberados, temProcedimentosConfigurados }: ConsultoriaPlanosProps) {
  const messages = getMessages();
  const t = messages.dashboard.consultoria;
  const radar = messages.dashboard.radar;

  if (planos.length === 0) {
    return (
      <div className="glass-card rounded-2xl p-6 shadow-panel">
        <div className="flex items-center gap-3">
          <div className="chip-tint tint-green flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
            <CheckCircle2 className="h-[19px] w-[19px]" strokeWidth={2} />
          </div>
          <div>
            <h2 className="text-[15px] font-extrabold text-ink">{t.semPlanosTitulo}</h2>
            <p className="text-[12.5px] text-neutral-500">{t.semPlanos}</p>
          </div>
        </div>
        {!temProcedimentosConfigurados && (
          <div className="mt-4 rounded-xl border border-dashed border-neutral-300 p-4 text-sm text-neutral-500">
            {radar.semConfig}{" "}
            <Link href="/procedimentos" className="font-semibold text-ink hover:underline">
              {radar.irProcedimentos}
            </Link>
          </div>
        )}
        <p className="mt-4 flex items-start gap-2 text-[12.5px] text-neutral-500">
          <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber" strokeWidth={2.4} />
          {t.semPlanosDica}
        </p>
      </div>
    );
  }

  const criticos = planos.filter((p) => p.severidade === "vermelho").length;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-[13px] font-bold text-ink">
          <ClipboardList className="h-4 w-4 text-neutral-500" strokeWidth={2.2} />
          {t.resumo(planos.length, criticos)}
        </p>
        <p className="text-[12px] text-neutral-500">{t.quandoResolver}</p>
      </div>

      <ol className="flex flex-col gap-4">
        {planos.map((plano, indice) => {
          const critico = plano.severidade === "vermelho";
          const titulo =
            plano.diagnostico.tipo === "alerta" ? radar.alerta(plano.diagnostico.mensagem) : t.caixaTitulo;

          return (
            <li
              key={plano.id}
              className={cn(
                "glass-card rounded-2xl p-5 shadow-panel",
                critico ? "border-l-4 border-l-alert" : "border-l-4 border-l-amber"
              )}
            >
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={cn(
                    "chip-tint rounded-full px-2.5 py-0.5 text-[11px] font-extrabold",
                    critico ? "tint-alert" : "tint-amber"
                  )}
                >
                  {critico ? t.critico : t.atencao}
                </span>
                {indice === 0 && (
                  <span className="rounded-full bg-ink px-2.5 py-0.5 text-[11px] font-bold text-card">
                    {t.comeceAqui}
                  </span>
                )}
              </div>

              <h2 className="mt-2.5 text-[16px] font-extrabold text-ink">{titulo}</h2>

              {plano.impactoPorAtendimento !== null && (
                <p className="mt-1 text-[12.5px] text-neutral-600">
                  {rich(t.porAtendimento(Math.abs(plano.impactoPorAtendimento)))}
                  {plano.atendimentos !== null && (
                    <>
                      {" · "}
                      {plano.atendimentos > 0 && plano.impactoPeriodo !== null
                        ? rich(t.noPeriodo(Math.abs(plano.impactoPeriodo), plano.atendimentos))
                        : t.semAtendimentos}
                    </>
                  )}
                </p>
              )}

              <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.12em] text-neutral-400">{t.oQueFazer}</p>
              <ol className="mt-2 flex flex-col gap-2.5">
                {plano.passos.map((passo, i) => (
                  <li key={`${plano.id}-${i}`} className="flex items-start gap-3 text-[13.5px] leading-relaxed text-neutral-700">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-ink/[0.07] text-[11px] font-extrabold text-ink tabular-nums">
                      {i + 1}
                    </span>
                    <span>{rich(t.passo(passo))}</span>
                  </li>
                ))}
              </ol>

              {destinosLiberados[plano.destino] && (
                <Link
                  href={ROTA_DESTINO[plano.destino]}
                  className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-bold text-green-ink hover:underline"
                >
                  {t.destinos[plano.destino]}
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.4} />
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
