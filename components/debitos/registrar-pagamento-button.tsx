"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { registrarPagamento } from "@/app/(dashboard)/debitos/actions";
import type { FormaPagamento } from "@/types/debito";

interface RegistrarPagamentoButtonProps {
  debitoId: string;
  saldo: number;
  formas: FormaPagamento[];
}

const brl = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const hojeISO = () => new Date().toLocaleDateString("sv-SE");

export function RegistrarPagamentoButton({
  debitoId,
  saldo,
  formas,
}: RegistrarPagamentoButtonProps) {
  const router = useRouter();
  const [aberto, setAberto] = useState(false);
  const [formaId, setFormaId] = useState("");
  const [valor, setValor] = useState(String(saldo));
  const [data, setData] = useState(hojeISO());
  const [salvando, setSalvando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const forma = formas.find((f) => f.id === formaId);
  const valorNum = Number(valor) || 0;
  const taxa = forma ? (valorNum * forma.taxaPercentual) / 100 : 0;

  function fechar() {
    setAberto(false);
    setFormaId("");
    setValor(String(saldo));
    setData(hojeISO());
    setError(null);
  }

  async function handleSubmit() {
    if (!formaId) {
      setError("Selecione a forma de pagamento.");
      return;
    }

    setSalvando(true);
    setError(null);

    const result = await registrarPagamento({
      debitoId,
      formaPagamentoId: formaId,
      valor: valorNum,
      dataPagamento: data,
    });

    setSalvando(false);

    if (result.error) {
      setError(result.error);
      return;
    }

    fechar();
    router.refresh();
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setAberto(true)}
        className="rounded-lg bg-green/10 px-3 py-1.5 text-sm font-medium text-green transition-opacity hover:opacity-80"
      >
        Registrar pagamento
      </button>

      {aberto ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/40 px-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-lg">
            <h2 className="text-lg font-semibold text-navy">
              Registrar pagamento
            </h2>
            <p className="mt-1 text-sm text-neutral-500">
              Saldo devedor: {brl(saldo)}
            </p>

            <div className="mt-5 flex flex-col gap-4">
              <div>
                <label
                  htmlFor="forma"
                  className="block text-sm font-medium text-navy"
                >
                  Forma de pagamento
                </label>
                <select
                  id="forma"
                  value={formaId}
                  onChange={(e) => {
                    setFormaId(e.target.value);
                    setError(null);
                  }}
                  className="mt-1.5 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none focus:border-navy"
                >
                  <option value="">Selecione…</option>
                  {formas.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.nome}
                      {f.taxaPercentual > 0 ? ` (${f.taxaPercentual}%)` : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="valor-pg"
                    className="block text-sm font-medium text-navy"
                  >
                    Valor
                  </label>
                  <input
                    id="valor-pg"
                    type="number"
                    min={0}
                    step={10}
                    value={valor}
                    onChange={(e) => setValor(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm tabular-nums text-navy outline-none focus:border-navy"
                  />
                </div>

                <div>
                  <label
                    htmlFor="data-pg"
                    className="block text-sm font-medium text-navy"
                  >
                    Data
                  </label>
                  <input
                    id="data-pg"
                    type="date"
                    value={data}
                    onChange={(e) => setData(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none focus:border-navy"
                  />
                </div>
              </div>

              {forma && taxa > 0 ? (
                <div className="rounded-lg bg-amber/10 px-3 py-2.5 text-sm text-neutral-600">
                  Taxa de {forma.taxaPercentual}%:{" "}
                  <span className="font-medium text-navy">{brl(taxa)}</span>.
                  Entram {brl(valorNum - taxa)} líquidos
                  {forma.prazoDias > 0
                    ? `, em ${forma.prazoDias} dias.`
                    : "."}
                </div>
              ) : null}

              {error ? <p className="text-sm text-red-600">{error}</p> : null}
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={fechar}
                disabled={salvando}
                className="rounded-lg px-4 py-2 text-sm font-medium text-neutral-600 transition-colors hover:bg-neutral-100"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                disabled={salvando}
                className="rounded-lg bg-green px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60"
              >
                {salvando ? "Registrando…" : "Registrar"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}