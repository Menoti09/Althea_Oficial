"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Trash2 } from "lucide-react";
import {
  criarConvenio,
  removerConvenio,
  salvarPrecoConvenio,
} from "@/app/(dashboard)/configuracoes/convenios-actions";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useT } from "@/components/i18n/i18n-provider";

export interface ConvenioConfig {
  id: string;
  nome: string;
  prazoRecebimentoDias: number;
  /** procedimentoId -> valor pago pelo convênio */
  precos: Record<string, number>;
}

export interface ProcedimentoConvenioConfig {
  id: string;
  nome: string;
  precoVenda: number;
  /** null quando custo fixo/horas úteis ainda não foram configurados */
  custoTotal: number | null;
}

interface ConveniosCardProps {
  convenios: ConvenioConfig[];
  procedimentos: ProcedimentoConvenioConfig[];
  indisponivel: boolean;
}

const INPUT =
  "rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green";

export function ConveniosCard({ convenios, procedimentos, indisponivel }: ConveniosCardProps) {
  const t = useT().config.convenios;
  const router = useRouter();
  const [nome, setNome] = useState("");
  const [prazo, setPrazo] = useState("30");
  const [error, setError] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [aberto, setAberto] = useState<string | null>(null);

  async function handleAdicionar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSalvando(true);
    const result = await criarConvenio({ nome, prazoRecebimentoDias: Number(prazo) });
    setSalvando(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    setNome("");
    setPrazo("30");
    router.refresh();
  }

  async function handleRemover(convenio: ConvenioConfig) {
    if (!confirm(t.confirmarRemover(convenio.nome))) {
      return;
    }
    const result = await removerConvenio(convenio.id);
    if (result.error) {
      alert(result.error);
      return;
    }
    router.refresh();
  }

  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-panel">
      <h2 className="text-sm font-semibold text-navy">{t.titulo}</h2>
      <p className="mt-1 text-sm text-neutral-500">
        {t.texto}
      </p>

      {indisponivel ? (
        <p className="mt-4 rounded-xl border border-dashed border-neutral-300 p-4 text-sm text-neutral-500">
          {t.indisponivel}
        </p>
      ) : (
        <>
          <form onSubmit={handleAdicionar} className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex flex-1 flex-col gap-1.5">
              <label htmlFor="convenio-nome" className="text-sm font-medium text-navy">
                {t.nome}
              </label>
              <input
                id="convenio-nome"
                type="text"
                required
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder={t.nomePh}
                className={INPUT}
              />
            </div>
            <div className="flex flex-col gap-1.5 sm:w-44">
              <label htmlFor="convenio-prazo" className="text-sm font-medium text-navy">
                {t.recebeEm}
              </label>
              <input
                id="convenio-prazo"
                type="number"
                min={0}
                max={365}
                required
                value={prazo}
                onChange={(e) => setPrazo(e.target.value)}
                className={INPUT}
              />
            </div>
            <button
              type="submit"
              disabled={salvando}
              className="rounded-lg bg-green px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {salvando ? t.adicionando : t.adicionar}
            </button>
          </form>

          {error && (
            <p className="mt-2 text-sm text-red" role="alert">
              {error}
            </p>
          )}

          {convenios.length > 0 && (
            <ul className="mt-5 flex flex-col divide-y divide-neutral-100 rounded-xl border border-neutral-200">
              {convenios.map((convenio) => {
                const expandido = aberto === convenio.id;
                const qtdPrecos = Object.keys(convenio.precos).length;
                return (
                  <li key={convenio.id}>
                    <div className="flex items-center gap-3 px-4 py-3">
                      <button
                        type="button"
                        onClick={() => setAberto(expandido ? null : convenio.id)}
                        className="flex flex-1 items-center gap-2 text-left"
                        aria-expanded={expandido}
                      >
                        <ChevronDown
                          className={cn("h-4 w-4 shrink-0 text-neutral-400 transition-transform", expandido && "rotate-180")}
                        />
                        <span>
                          <span className="block text-sm font-semibold text-navy">{convenio.nome}</span>
                          <span className="block text-xs text-neutral-500">
                            {t.resumo(convenio.prazoRecebimentoDias, qtdPrecos)}
                          </span>
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemover(convenio)}
                        className="rounded-md p-1.5 text-neutral-400 transition-colors hover:bg-red/5 hover:text-red"
                        aria-label={t.remover(convenio.nome)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    {expandido && (
                      <div className="border-t border-neutral-100 px-4 pb-4 pt-3">
                        {procedimentos.length === 0 ? (
                          <p className="text-sm text-neutral-500">
                            {t.semProcedimentos}
                          </p>
                        ) : (
                          <div className="overflow-x-auto">
                            <table className="w-full min-w-[520px] text-sm">
                              <thead>
                                <tr className="text-left text-xs text-neutral-500">
                                  <th className="pb-2 font-medium">{t.colProcedimento}</th>
                                  <th className="pb-2 font-medium">{t.colParticular}</th>
                                  <th className="pb-2 font-medium">{t.colCusto}</th>
                                  <th className="pb-2 font-medium">{t.colPaga}</th>
                                  <th className="pb-2 font-medium">{t.colMargem}</th>
                                </tr>
                              </thead>
                              <tbody>
                                {procedimentos.map((procedimento) => (
                                  <PrecoRow
                                    key={procedimento.id}
                                    convenioId={convenio.id}
                                    procedimento={procedimento}
                                    valorAtual={convenio.precos[procedimento.id] ?? null}
                                  />
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </div>
  );
}

function PrecoRow({
  convenioId,
  procedimento,
  valorAtual,
}: {
  convenioId: string;
  procedimento: ProcedimentoConvenioConfig;
  valorAtual: number | null;
}) {
  const t = useT().config.convenios;
  const router = useRouter();
  const [valor, setValor] = useState(valorAtual === null ? "" : String(valorAtual));
  const [status, setStatus] = useState<"idle" | "salvando" | "salvo" | "erro">("idle");

  const valorNumerico = valor.trim() ? Number(valor.replace(",", ".")) : null;
  const valorEfetivo = valorNumerico ?? procedimento.precoVenda;
  const margem =
    procedimento.custoTotal !== null && Number.isFinite(valorEfetivo)
      ? valorEfetivo - procedimento.custoTotal
      : null;

  async function handleBlur() {
    if (valorNumerico === valorAtual) return;
    if (valorNumerico !== null && (!Number.isFinite(valorNumerico) || valorNumerico < 0)) {
      setStatus("erro");
      return;
    }
    setStatus("salvando");
    const result = await salvarPrecoConvenio({
      convenioId,
      procedimentoId: procedimento.id,
      valor: valorNumerico,
    });
    if (result.error) {
      setStatus("erro");
      return;
    }
    setStatus("salvo");
    router.refresh();
  }

  return (
    <tr className="border-t border-neutral-100">
      <td className="py-2 pr-3 font-medium text-navy">{procedimento.nome}</td>
      <td className="py-2 pr-3 text-neutral-600">{formatCurrency(procedimento.precoVenda)}</td>
      <td className="py-2 pr-3 text-neutral-600">
        {procedimento.custoTotal === null ? "—" : formatCurrency(procedimento.custoTotal)}
      </td>
      <td className="py-2 pr-3">
        <input
          type="text"
          inputMode="decimal"
          value={valor}
          onChange={(e) => {
            setValor(e.target.value);
            setStatus("idle");
          }}
          onBlur={handleBlur}
          placeholder={String(procedimento.precoVenda)}
          aria-label={t.valorAria(procedimento.nome)}
          className={cn(
            "w-28 rounded-lg border px-2.5 py-1.5 text-sm text-navy outline-none focus:border-green focus:ring-1 focus:ring-green",
            status === "erro" ? "border-red" : "border-neutral-300"
          )}
        />
        {status === "salvando" && <span className="ml-2 text-xs text-neutral-400">{t.salvando}</span>}
        {status === "salvo" && <span className="ml-2 text-xs text-green">{t.salvo}</span>}
        {status === "erro" && <span className="ml-2 text-xs text-red">{t.erro}</span>}
      </td>
      <td
        className={cn(
          "py-2 font-semibold",
          margem === null ? "text-neutral-400" : margem < 0 ? "text-red" : "text-green"
        )}
      >
        {margem === null ? "—" : formatCurrency(margem)}
      </td>
    </tr>
  );
}
