"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import { Receipt, Plus } from "lucide-react";
import { useT, useTraduzErro } from "@/components/i18n/i18n-provider";
import { createDebito } from "@/app/(dashboard)/pacientes/debitos-actions";
import { formatDateBR } from "@/lib/format";

interface Debito {
  id: string;
  descricao: string;
  valor: number;
  data_vencimento: string | null;
  saldo_aberto: number;
}

export function DebitosTab({ pacienteId }: { pacienteId: string }) {
  const { pacientes: tp } = useT();
  const t = tp.debitos;
  const tr = useTraduzErro();
  const [debitos, setDebitos] = useState<Debito[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [descricao, setDescricao] = useState("");
  const [valor, setValor] = useState("");
  const [vencimento, setVencimento] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchDebitos = useCallback(async () => {
    const supabase = createClient();
    // saldo_aberto nao existe na tabela debitos — so a view
    // debitos_com_saldo calcula isso (coluna "saldo" la). Consultar a
    // tabela base aqui sempre falhava e o erro era engolido, entao a
    // aba nunca mostrava nada (mesmo bug de OrcamentosTab).
    const { data, error: fetchError } = await supabase
      .from("debitos_com_saldo")
      .select("id, descricao, valor, vencimento, saldo_aberto:saldo")
      .eq("paciente_id", pacienteId)
      .order("vencimento", { ascending: true });

    if (fetchError) {
      console.error("DebitosTab: falha ao buscar debitos", fetchError);
    } else {
      setDebitos(
        (data || []).map((d) => ({
          id: d.id,
          descricao: d.descricao,
          valor: Number(d.valor),
          data_vencimento: d.vencimento,
          saldo_aberto: Number(d.saldo_aberto),
        }))
      );
    }
    setLoading(false);
  }, [pacienteId]);

  useEffect(() => {
    fetchDebitos();
  }, [fetchDebitos]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const valorNumerico = Number(valor.replace(",", "."));
    if (!descricao.trim()) {
      setError(tr("Informe uma descrição."));
      return;
    }
    if (!Number.isFinite(valorNumerico) || valorNumerico <= 0) {
      setError(tr("Informe um valor válido."));
      return;
    }

    setIsSubmitting(true);
    const result = await createDebito({
      pacienteId,
      descricao: descricao.trim(),
      valor: valorNumerico,
      vencimento: vencimento || null,
    });
    setIsSubmitting(false);

    if (result.error) {
      setError(result.error);
      return;
    }

    setDescricao("");
    setValor("");
    setVencimento("");
    setFormOpen(false);
    await fetchDebitos();
  }

  if (loading) return <p className="text-sm text-neutral-500">{tp.carregando}</p>;

  const totalDebito = debitos.reduce((sum, d) => sum + d.saldo_aberto, 0);

  return (
    <div className="space-y-2">
      {debitos.length === 0 ? (
        <div className="text-center py-4">
          <Receipt size={32} className="mx-auto text-neutral-300 mb-2" />
          <p className="text-sm text-neutral-500">{t.vazio}</p>
        </div>
      ) : (
        <>
          {debitos.map((debito) => (
            <div key={debito.id} className="p-3 bg-white rounded border border-neutral-200">
              <p className="font-medium text-sm text-navy">{debito.descricao}</p>
              <div className="flex justify-between items-center mt-2 text-sm">
                <span className="text-neutral-500">
                  {debito.data_vencimento
                    ? formatDateBR(debito.data_vencimento)
                    : t.semVencimento}
                </span>
                <span className="font-bold text-red-600">
                  R$ {debito.saldo_aberto.toFixed(2)}
                </span>
              </div>
            </div>
          ))}
          <div className="mt-4 pt-3 border-t border-neutral-200">
            <div className="flex justify-between items-center">
              <span className="font-medium text-navy">{t.total}</span>
              <span className="font-bold text-lg text-red-600">
                R$ {totalDebito.toFixed(2)}
              </span>
            </div>
          </div>
        </>
      )}

      {formOpen ? (
        <form
          onSubmit={handleSubmit}
          className="mt-3 flex flex-col gap-2 rounded border border-neutral-200 bg-white p-3"
        >
          <input
            type="text"
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            placeholder={t.descricaoPh}
            className="rounded border border-neutral-300 px-2 py-1.5 text-sm text-navy outline-none focus:border-green"
          />
          <div className="flex gap-2">
            <input
              type="text"
              value={valor}
              onChange={(e) => setValor(e.target.value)}
              placeholder={tp.orcamentos.valorPh}
              className="w-1/2 rounded border border-neutral-300 px-2 py-1.5 text-sm text-navy outline-none focus:border-green"
            />
            <input
              type="date"
              value={vencimento}
              onChange={(e) => setVencimento(e.target.value)}
              className="w-1/2 rounded border border-neutral-300 px-2 py-1.5 text-sm text-navy outline-none focus:border-green"
            />
          </div>
          {error && (
            <p className="text-xs text-red" role="alert">
              {error}
            </p>
          )}
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded bg-green px-3 py-1.5 text-xs font-medium text-white hover:opacity-90 disabled:opacity-60"
            >
              {isSubmitting ? tp.salvando : t.salvar}
            </button>
            <button
              type="button"
              onClick={() => {
                setFormOpen(false);
                setError(null);
              }}
              className="rounded px-3 py-1.5 text-xs font-medium text-neutral-500 hover:text-neutral-700"
            >
              {tp.cancelar}
            </button>
          </div>
        </form>
      ) : (
        <button
          onClick={() => setFormOpen(true)}
          className="mt-2 flex items-center gap-1 mx-auto text-sm text-green hover:underline"
        >
          <Plus size={14} />
          {t.novo}
        </button>
      )}
    </div>
  );
}
