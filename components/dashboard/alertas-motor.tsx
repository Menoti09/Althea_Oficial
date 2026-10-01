import Link from "next/link";
import { AlertTriangle, CheckCircle2, Radar } from "lucide-react";
import type { Alerta, Severidade } from "@/lib/motor/types";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";
import { getMessages } from "@/lib/i18n/server";

interface AlertasMotorProps {
  alertas: Alerta[];
  temProcedimentosConfigurados: boolean;
}

const SEVERIDADE_ORDEM: Record<Severidade, number> = {
  vermelho: 0,
  amarelo: 1,
  verde: 2,
};

const SEVERIDADE_LINHA: Record<Severidade, string> = {
  vermelho: "aviso-critico",
  amarelo: "border border-amber/35 bg-amber/[0.07]",
  verde: "border border-green/30 bg-green/[0.06]",
};

const SEVERIDADE_DOT: Record<Severidade, string> = {
  vermelho: "bg-alert shadow-[0_0_10px_rgb(var(--alert))]",
  amarelo: "bg-amber",
  verde: "bg-green",
};

export function AlertasMotor({ alertas, temProcedimentosConfigurados }: AlertasMotorProps) {
  const t = getMessages().dashboard.radar;
  const ordenados = [...alertas].sort(
    (a, b) =>
      SEVERIDADE_ORDEM[a.severidade] - SEVERIDADE_ORDEM[b.severidade] ||
      b.impactoReais - a.impactoReais
  );

  return (
    <div className="glass-card rounded-2xl p-5 shadow-panel">
      <div className="flex items-center gap-3">
        <div className="chip-tint tint-green flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
          <Radar className="h-[19px] w-[19px]" strokeWidth={2} />
        </div>
        <div>
          <h2 className="text-[15px] font-extrabold text-ink">{t.titulo}</h2>
          <p className="text-[11.5px] text-neutral-500">{t.sub}</p>
        </div>
        {ordenados.length > 0 && (
          <span className="chip-tint tint-alert ml-auto shrink-0 rounded-full px-3 py-1 text-[12px] font-extrabold">
            {ordenados.length}
          </span>
        )}
      </div>

      {!temProcedimentosConfigurados ? (
        <div className="mt-4 rounded-xl border border-dashed border-neutral-300 p-4 text-sm text-neutral-500">
          {t.semConfig}{" "}
          <Link href="/procedimentos" className="font-semibold text-ink hover:underline">
            {t.irProcedimentos}
          </Link>
        </div>
      ) : ordenados.length === 0 ? (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-green/30 bg-green/[0.07] p-4 text-sm text-neutral-600">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-green-ink" />
          {t.semAlertas}
        </div>
      ) : (
        <ul className="mt-4 grid max-h-[560px] grid-cols-1 gap-2 overflow-y-auto pr-1 2xl:grid-cols-2">
          {ordenados.map((alerta) => {
            const critico = alerta.severidade === "vermelho";
            return (
              <li
                key={alerta.id}
                className={cn("flex items-start gap-3 rounded-xl px-3.5 py-3", SEVERIDADE_LINHA[alerta.severidade])}
              >
                {critico ? (
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-alert" strokeWidth={2.4} />
                ) : (
                  <span className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", SEVERIDADE_DOT[alerta.severidade])} />
                )}
                <div className="min-w-0">
                  <p className={cn("text-[13px] font-bold", critico ? "text-ink" : "text-neutral-800")}>
                    {t.alerta(alerta.mensagem)}
                  </p>
                  {alerta.severidade !== "verde" && (
                    <p className="mt-0.5 text-[12px] text-neutral-500">
                      {t.impacto}{" "}
                      <span className={cn("font-bold tabular-nums", critico ? "text-alert" : "text-neutral-700")}>
                        {formatCurrency(Math.abs(alerta.impactoReais))}
                      </span>
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
