import Link from "next/link";
import { CheckCircle2, Sparkles } from "lucide-react";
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

const SEVERIDADE_DOT: Record<Severidade, string> = {
  vermelho: "bg-red",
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
    <div className="rounded-2xl border border-neutral-200 bg-[linear-gradient(165deg,rgb(var(--card)),rgb(var(--green)/0.08)_220%)] p-5 shadow-panel">
      <div className="flex items-center gap-3">
        <div className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-xl bg-[linear-gradient(135deg,rgb(var(--green)),rgb(var(--navy)))]">
          <Sparkles className="h-[18px] w-[18px] text-white" strokeWidth={2} />
        </div>
        <div>
          <h2 className="text-[15px] font-extrabold text-ink">{t.titulo}</h2>
          <p className="text-[11.5px] text-neutral-500">
            {t.sub}
          </p>
        </div>
        {ordenados.length > 0 && (
          <span className="ml-auto shrink-0 rounded-full bg-red/12 px-2.5 py-1 text-[11px] font-extrabold text-red">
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
        <div className="mt-4 flex items-center gap-2 rounded-xl bg-green/8 p-4 text-sm text-neutral-600">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-green-ink" />
          {t.semAlertas}
        </div>
      ) : (
        <ul className="mt-4 flex max-h-[420px] flex-col overflow-y-auto pr-1">
          {ordenados.map((alerta, i) => {
            const dot = SEVERIDADE_DOT[alerta.severidade];
            return (
              <li
                key={alerta.id}
                className={cn(
                  "flex items-start gap-2.5 px-1 py-2.5",
                  i > 0 && "border-t border-ink/[0.06]"
                )}
              >
                <span className={cn("mt-1.5 h-[7px] w-[7px] shrink-0 rounded-full", dot)} />
                <div>
                  <p className="text-[12.5px] font-bold text-neutral-800">{t.alerta(alerta.mensagem)}</p>
                  {alerta.severidade !== "verde" && (
                    <p className="mt-0.5 text-[11.5px] text-neutral-500">
                      {t.impacto} {formatCurrency(Math.abs(alerta.impactoReais))}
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
