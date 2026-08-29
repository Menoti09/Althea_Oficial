"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { addItem, removeItem } from "@/app/(dashboard)/orcamentos/actions";
import type { OrcamentoItem } from "@/types/orcamento";

interface ProcedimentoOpcao {
  id: string;
  nome: string;
  precoVenda: number;
}

interface ItensOrcamentoProps {
  orcamentoId: string;
  itens: OrcamentoItem[];
  procedimentos: ProcedimentoOpcao[];
  somenteLeitura: boolean;
}

const brl = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export function ItensOrcamento({
  orcamentoId,
  itens,
  procedimentos,
  somenteLeitura,
}: ItensOrcamentoProps) {
  const router = useRouter();
  const [procedimentoId, setProcedimentoId] = useState("");
  const [descricao, setDescricao] = useState("");
  const [quantidade, setQuantidade] = useState("1");
  const [valor, setValor] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [removendoId, setRemovendoId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const total = itens.reduce(
    (soma, i) => soma + i.quantidade * i.valorUnitario,
    0
  );

  function handleProcedimento(id: string) {
    setProcedimentoId(id);
    setError(null);

    const p = procedimentos.find((x) => x.id === id);
    if (p) {
      setDescricao(p.nome);
      setValor(String(p.precoVenda));
    }
  }

  async function handleAdd() {
    setSalvando(true);
    setError(null);

    const result = await addItem({
      orcamentoId,
      procedimentoId: procedimentoId || null,
      descricao,
      quantidade: Number(quantidade),
      valorUnitario: Number(valor),
    });

    setSalvando(false);

    if (result.error) {
      setError(result.error);
      return;
    }

    setProcedimentoId("");
    setDescricao("");
    setQuantidade("1");
    setValor("");
    router.refresh();
  }

  async function handleRemove(id: string) {
    setRemovendoId(id);
    setError(null);

    const result = await removeItem(id);

    setRemovendoId(null);

    if (result.error) {
      setError(result.error);
      return;
    }

    router.refresh();
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-neutral-200 text-left text-xs uppercase tracking-wide text-neutral-500">
              <th className="px-5 py-3 font-medium">Item</th>
              <th className="px-5 py-3 text-right font-medium">Qtd</th>
              <th className="px-5 py-3 text-right font-medium">Valor un.</th>
              <th className="px-5 py-3 text-right font-medium">Subtotal</th>
              {somenteLeitura ? null : <th className="w-12" />}
            </tr>
          </thead>
          <tbody>
            {itens.length === 0 ? (
              <tr>
                <td
                  colSpan={somenteLeitura ? 4 : 5}
                  className="px-5 py-8 text-center text-neutral-500"
                >
                  Nenhum item neste orçamento ainda.
                </td>
              </tr>
            ) : (
              itens.map((i) => (
                <tr key={i.id} className="border-b border-neutral-100 last:border-0">
                  <td className="px-5 py-3 font-medium text-navy">{i.descricao}</td>
                  <td className="px-5 py-3 text-right tabular-nums text-neutral-600">
                    {i.quantidade}
                  </td>
                  <td className="px-5 py-3 text-right tabular-nums text-neutral-600">
                    {brl(i.valorUnitario)}
                  </td>
                  <td className="px-5 py-3 text-right font-semibold tabular-nums text-navy">
                    {brl(i.quantidade * i.valorUnitario)}
                  </td>
                  {somenteLeitura ? null : (
                    <td className="px-3 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleRemove(i.id)}
                        disabled={removendoId === i.id}
                        aria-label={`Remover ${i.descricao}`}
                        className="rounded-lg p-1.5 text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-red-600 disabled:opacity-50"
                      >
                        <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                      </button>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
          <tfoot>
            <tr className="border-t border-neutral-200 bg-neutral-50">
              <td colSpan={3} className="px-5 py-3 font-medium text-navy">
                Total
              </td>
              <td className="px-5 py-3 text-right text-base font-semibold tabular-nums text-navy">
                {brl(total)}
              </td>
              {somenteLeitura ? null : <td />}
            </tr>
          </tfoot>
        </table>
      </div>

      {somenteLeitura ? (
        <p className="text-sm text-neutral-500">
          Este orçamento já foi decidido. Reabra na lista para editar os itens.
        </p>
      ) : (
        <div className="rounded-xl border border-neutral-200 bg-white p-5">
          <h2 className="text-base font-semibold text-navy">Adicionar item</h2>

          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="lg:col-span-2">
              <label htmlFor="procedimento" className="block text-sm font-medium text-navy">
                Procedimento
              </label>
              <select
                id="procedimento"
                value={procedimentoId}
                onChange={(e) => handleProcedimento(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none focus:border-navy"
              >
                <option value="">Item avulso…</option>
                {procedimentos.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nome} — {brl(p.precoVenda)}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-2">
              <label htmlFor="descricao-item" className="block text-sm font-medium text-navy">
                Descrição
              </label>
              <input
                id="descricao-item"
                type="text"
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
                placeholder="Restauração em resina"
                className="mt-1.5 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none focus:border-navy"
              />
            </div>

            <div>
              <label htmlFor="quantidade" className="block text-sm font-medium text-navy">
                Quantidade
              </label>
              <input
                id="quantidade"
                type="number"
                min={1}
                step={1}
                value={quantidade}
                onChange={(e) => setQuantidade(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm tabular-nums text-navy outline-none focus:border-navy"
              />
            </div>

            <div>
              <label htmlFor="valor" className="block text-sm font-medium text-navy">
                Valor unitário
              </label>
              <input
                id="valor"
                type="number"
                min={0}
                step={10}
                value={valor}
                onChange={(e) => setValor(e.target.value)}
                placeholder="0,00"
                className="mt-1.5 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm tabular-nums text-navy outline-none focus:border-navy"
              />
            </div>
          </div>

          {error ? <p className="mt-3 text-sm text-red-600">{error}</p> : null}

          <button
            type="button"
            onClick={handleAdd}
            disabled={salvando}
            className="mt-4 rounded-lg bg-green px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {salvando ? "Adicionando…" : "Adicionar item"}
          </button>
        </div>
      )}
    </div>
  );
}