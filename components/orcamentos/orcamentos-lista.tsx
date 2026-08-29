"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { cn } from "@/lib/utils";
import {
  ORCAMENTO_STATUS_BADGE_CLASSES,
  ORCAMENTO_STATUS_LABELS,
  ORCAMENTO_STATUS_OPTIONS,
} from "@/lib/orcamentos/config";
import { updateOrcamentoStatus } from "@/app/(dashboard)/orcamentos/actions";
import type { OrcamentoComTotal, OrcamentoStatus } from "@/types/orcamento";

type OrcamentoLinha = OrcamentoComTotal & { pacienteNome: string };

interface OrcamentosListaProps {
  orcamentos: OrcamentoLinha[];
}

const brl = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const dataCurta = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("pt-BR");

export function OrcamentosLista({ orcamentos }: OrcamentosListaProps) {
  const router = useRouter();
  const [filtro, setFiltro] = useState<OrcamentoStatus | "todos">("todos");
  const [salvandoId, setSalvandoId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const visiveis =
    filtro === "todos"
      ? orcamentos
      : orcamentos.filter((o) => o.status === filtro);

  const totalAberto = orcamentos
    .filter((o) => o.status === "aberto")
    .reduce((soma, o) => soma + o.valorTotal, 0);

  async function handleStatus(id: string, status: OrcamentoStatus) {
    setSalvandoId(id);
    setError(null);

    const result = await updateOrcamentoStatus(id, status);

    setSalvandoId(null);

    if (result.error) {
      setError(result.error);
      return;
    }

    router.refresh();
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-xl border border-neutral-200 bg-white px-5 py-4">
        <p className="text-sm text-neutral-500">Parado esperando resposta</p>
        <p className="mt-1 text-2xl font-semibold text-navy">
          {brl(totalAberto)}
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {(["todos", ...ORCAMENTO_STATUS_OPTIONS] as const).map((opcao) => (
          <button
            key={opcao}
            type="button"
            onClick={() => setFiltro(opcao)}
            className={cn(
              "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
              filtro === opcao
                ? "bg-navy text-white"
                : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200"
            )}
          >
            {opcao === "todos" ? "Todos" : ORCAMENTO_STATUS_LABELS[opcao]}
          </button>
        ))}
      </div>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      {visiveis.length === 0 ? (
        <p className="rounded-xl border border-dashed border-neutral-300 bg-white px-5 py-8 text-center text-sm text-neutral-500">
          Nenhum orçamento com esse status.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {visiveis.map((o) => (
            <li
              key={o.id}
              className="rounded-xl border border-neutral-200 bg-white px-5 py-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <Link href={`/orcamentos/${o.id}`} className="font-medium text-navy hover:underline">
                    {o.pacienteNome}
                  </Link>                  <p className="mt-0.5 text-sm text-neutral-500">
                    {o.descricao ?? "Sem descrição"} · {dataCurta(o.data)} ·{" "}
                    {o.qtdItens === 0
                      ? "nenhum item"
                      : o.qtdItens === 1
                        ? "1 item"
                        : `${o.qtdItens} itens`}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-base font-semibold tabular-nums text-navy">
                    {brl(o.valorTotal)}
                  </span>
                  <span
                    className={cn(
                      "rounded-lg px-2.5 py-1 text-xs font-medium",
                      ORCAMENTO_STATUS_BADGE_CLASSES[o.status]
                    )}
                  >
                    {ORCAMENTO_STATUS_LABELS[o.status]}
                  </span>
                </div>
              </div>

              {o.status === "aberto" ? (
                <div className="mt-3 flex gap-2 border-t border-neutral-100 pt-3">
                  <button
                    type="button"
                    onClick={() => handleStatus(o.id, "aprovado")}
                    disabled={salvandoId === o.id}
                    className="rounded-lg bg-green/10 px-3 py-1.5 text-sm font-medium text-green transition-opacity hover:opacity-80 disabled:opacity-50"
                  >
                    Aprovar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStatus(o.id, "recusado")}
                    disabled={salvandoId === o.id}
                    className="rounded-lg bg-neutral-100 px-3 py-1.5 text-sm font-medium text-neutral-600 transition-colors hover:bg-neutral-200 disabled:opacity-50"
                  >
                    Recusar
                  </button>
                </div>
              ) : (
                <div className="mt-3 border-t border-neutral-100 pt-3">
                  <button
                    type="button"
                    onClick={() => handleStatus(o.id, "aberto")}
                    disabled={salvandoId === o.id}
                    className="text-sm font-medium text-neutral-500 underline underline-offset-4 hover:text-navy disabled:opacity-50"
                  >
                    Reabrir
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}