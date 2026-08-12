import { AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

const PLACEHOLDER_ALERTS = [
  {
    titulo: "Custo de material subiu 18% em Ortodontia",
    descricao:
      "O gasto com insumos do procedimento aumentou sem reajuste no preço cobrado.",
    severidade: "alta",
  },
  {
    titulo: "3 procedimentos com margem abaixo de 20%",
    descricao: "Esses procedimentos estão sendo vendidos praticamente no custo.",
    severidade: "media",
  },
  {
    titulo: "Taxa de no-show acima da média",
    descricao: "12% das consultas do mês foram canceladas ou não compareceram.",
    severidade: "media",
  },
] as const;

const SEVERITY_STYLES: Record<(typeof PLACEHOLDER_ALERTS)[number]["severidade"], string> = {
  alta: "border-red/20 bg-red/5 text-red",
  media: "border-amber/20 bg-amber/5 text-amber",
};

export function LeakRadar() {
  return (
    <div className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-base font-semibold text-navy">
          Radar de Vazamentos
        </h2>
        <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-xs font-medium text-neutral-500">
          Exemplo
        </span>
      </div>

      <div className="flex flex-col gap-3">
        {PLACEHOLDER_ALERTS.map((alert) => (
          <div
            key={alert.titulo}
            className={cn(
              "flex gap-3 rounded-lg border p-3",
              SEVERITY_STYLES[alert.severidade]
            )}
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} />
            <div>
              <p className="text-sm font-medium text-navy">{alert.titulo}</p>
              <p className="mt-0.5 text-xs text-neutral-500">{alert.descricao}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
