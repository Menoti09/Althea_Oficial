"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Loader2, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/format";
import type { AiApiResponse, AiContextData, RadarAlerta } from "@/types/ai-insights";

interface AiInsightsProps {
  data: AiContextData;
}

type LoadState<T> =
  | { status: "loading" }
  | { status: "success"; value: T }
  | { status: "error"; message: string };

const SEVERITY_STYLES: Record<RadarAlerta["severidade"], string> = {
  alta: "border-red/20 bg-red/5 text-red",
  media: "border-amber/20 bg-amber/5 text-amber",
  baixa: "border-green/20 bg-green/5 text-green",
};

async function fetchAnalise<T>(tipo: string, dados: unknown): Promise<T> {
  const response = await fetch("/api/ai", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ tipo, dados }),
  });

  const payload: AiApiResponse<T> = await response.json();

  if (!response.ok || payload.erro || payload.resultado === null) {
    throw new Error(payload.erro ?? "Não foi possível gerar essa análise agora.");
  }

  return payload.resultado;
}

export function AiInsights({ data }: AiInsightsProps) {
  const [radar, setRadar] = useState<LoadState<RadarAlerta[]>>({ status: "loading" });
  const [resumo, setResumo] = useState<LoadState<string>>({ status: "loading" });
  const [previsao, setPrevisao] = useState<LoadState<{ explicacao: string }>>({
    status: "loading",
  });

  useEffect(() => {
    let cancelled = false;

    setRadar({ status: "loading" });
    setResumo({ status: "loading" });
    setPrevisao({ status: "loading" });

    fetchAnalise<RadarAlerta[]>("radar", data.radar)
      .then((value) => {
        if (!cancelled) setRadar({ status: "success", value });
      })
      .catch((error: Error) => {
        if (!cancelled) setRadar({ status: "error", message: error.message });
      });

    fetchAnalise<string>("resumo", data.resumo)
      .then((value) => {
        if (!cancelled) setResumo({ status: "success", value });
      })
      .catch((error: Error) => {
        if (!cancelled) setResumo({ status: "error", message: error.message });
      });

    fetchAnalise<{ explicacao: string }>("previsao", data.previsao)
      .then((value) => {
        if (!cancelled) setPrevisao({ status: "success", value });
      })
      .catch((error: Error) => {
        if (!cancelled) setPrevisao({ status: "error", message: error.message });
      });

    return () => {
      cancelled = true;
    };
  }, [data]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <Sparkles className="h-4 w-4 text-green" strokeWidth={2} />
        <h2 className="text-base font-semibold text-navy">Insights com IA</h2>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm lg:col-span-2">
          <h3 className="mb-3 text-sm font-semibold text-navy">Radar de Vazamentos</h3>

          {radar.status === "loading" && <LoadingLine />}
          {radar.status === "error" && <ErrorLine message={radar.message} />}
          {radar.status === "success" && (
            <div className="flex flex-col gap-3">
              {radar.value.map((alerta) => (
                <div
                  key={alerta.titulo}
                  className={cn(
                    "flex gap-3 rounded-lg border p-3",
                    SEVERITY_STYLES[alerta.severidade]
                  )}
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} />
                  <div>
                    <p className="text-sm font-medium text-navy">{alerta.titulo}</p>
                    <p className="mt-0.5 text-xs text-neutral-500">{alerta.descricao}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm">
          <h3 className="mb-3 text-sm font-semibold text-navy">
            Previsão de Caixa (30 dias)
          </h3>
          <p
            className={cn(
              "text-2xl font-semibold",
              data.previsao.saldoProjetado30Dias >= 0 ? "text-green" : "text-red"
            )}
          >
            {formatCurrency(data.previsao.saldoProjetado30Dias)}
          </p>

          {previsao.status === "loading" && <LoadingLine />}
          {previsao.status === "error" && <ErrorLine message={previsao.message} />}
          {previsao.status === "success" && (
            <p className="mt-2 text-xs leading-relaxed text-neutral-500">
              {previsao.value.explicacao}
            </p>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm">
        <h3 className="mb-3 text-sm font-semibold text-navy">Resumo do Mês</h3>
        {resumo.status === "loading" && <LoadingLine />}
        {resumo.status === "error" && <ErrorLine message={resumo.message} />}
        {resumo.status === "success" && (
          <p className="text-sm leading-relaxed text-neutral-600">{resumo.value}</p>
        )}
      </div>
    </div>
  );
}

function LoadingLine() {
  return (
    <div className="flex items-center gap-2 py-4 text-sm text-neutral-400">
      <Loader2 className="h-4 w-4 animate-spin" />
      Analisando com IA...
    </div>
  );
}

function ErrorLine({ message }: { message: string }) {
  return (
    <p className="py-4 text-sm text-red" role="alert">
      {message}
    </p>
  );
}
