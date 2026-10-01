"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import { FileText, Plus, Check, X } from "lucide-react";
import { useT, useTraduzErro } from "@/components/i18n/i18n-provider";
import {
  createOrcamento,
  updateOrcamentoStatus,
  type OrcamentoStatus,
} from "@/app/(dashboard)/pacientes/orcamentos-actions";

interface Orcamento {
  id: string;
  descricao: string;
  valor_total: number;
  status: string;
  created_at: string;
}

export function OrcamentosTab({ pacienteId }: { pacienteId: string }) {
  const { pacientes: tp } = useT();
  const t = tp.orcamentos;
  const tr = useTraduzErro();
  const [orcamentos, setOrcamentos] = useState<Orcamento[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [descricao, setDescricao] = useState("");
  const [valor, setValor] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchOrcamentos = useCallback(async () => {
    const supabase = createClient();
    // valor_total nao existe na tabela orcamentos (e' calculado a partir
    // da soma de orcamento_itens) — so a view orcamentos_com_total tem
    // essa coluna. Consultar a tabela base aqui sempre falhava e o erro
    // era engolido, entao a aba nunca mostrava nada.
    const { data, error: fetchError } = await supabase
      .from("orcamentos_com_total")
      .select("id, descricao, valor_total, status, created_at")
      .eq("paciente_id", pacienteId)
      .order("created_at", { ascending: false });

    if (fetchError) {
      console.error("OrcamentosTab: falha ao buscar orcamentos", fetchError);
    } else {
      setOrcamentos(data || []);
    }
    setLoading(false);
  }, [pacienteId]);

  useEffect(() => {
    fetchOrcamentos();
  }, [fetchOrcamentos]);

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
    const result = await createOrcamento({
      pacienteId,
      descricao: descricao.trim(),
      valor: valorNumerico,
    });
    setIsSubmitting(false);

    if (result.error) {
      setError(result.error);
      return;
    }

    setDescricao("");
    setValor("");
    setFormOpen(false);
    await fetchOrcamentos();
  }

  async function handleStatusChange(id: string, status: OrcamentoStatus) {
    const anterior = orcamentos.find((o) => o.id === id)?.status;
    setOrcamentos((prev) => prev.map((o) => (o.id === id ? { ...o, status } : o)));

    const result = await updateOrcamentoStatus(id, pacienteId, status);
    if (result.error) {
      if (anterior) {
        setOrcamentos((prev) =>
          prev.map((o) => (o.id === id ? { ...o, status: anterior } : o))
        );
      }
      setError(result.error);
    }
  }

  if (loading) return <p className="text-sm text-neutral-500">{tp.carregando}</p>;

  return (
    <div className="space-y-2">
      {orcamentos.length === 0 ? (
        <div className="text-center py-4">
          <FileText size={32} className="mx-auto text-neutral-300 mb-2" />
          <p className="text-sm text-neutral-500">{t.vazio}</p>
        </div>
      ) : (
        orcamentos.map((orc) => (
          <div key={orc.id} className="p-3 bg-card rounded border border-neutral-200">
            <p className="font-medium text-sm text-ink">{orc.descricao}</p>
            <div className="flex justify-between items-center mt-2 text-sm">
              <span
                className={`px-2 py-1 rounded text-xs font-medium ${
                  orc.status === "aprovado"
                    ? "bg-green/10 text-green-ink"
                    : orc.status === "aberto"
                      ? "bg-amber/10 text-amber"
                      : "bg-neutral-100 text-neutral-600"
                }`}
              >
                {t.status[orc.status] ?? orc.status}
              </span>
              <span className="font-bold text-ink">R$ {orc.valor_total.toFixed(2)}</span>
            </div>
            {orc.status === "aberto" && (
              <div className="mt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => handleStatusChange(orc.id, "aprovado")}
                  className="flex items-center gap-1 rounded bg-green/10 px-2 py-1 text-xs font-medium text-green-ink hover:bg-green/20"
                >
                  <Check size={12} />
                  {t.aprovar}
                </button>
                <button
                  type="button"
                  onClick={() => handleStatusChange(orc.id, "recusado")}
                  className="flex items-center gap-1 rounded bg-red/10 px-2 py-1 text-xs font-medium text-red hover:bg-red/20"
                >
                  <X size={12} />
                  {t.recusar}
                </button>
              </div>
            )}
          </div>
        ))
      )}

      {formOpen ? (
        <form
          onSubmit={handleSubmit}
          className="mt-3 flex flex-col gap-2 rounded border border-neutral-200 bg-card p-3"
        >
          <input
            type="text"
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            placeholder={t.descricaoPh}
            className="rounded border border-neutral-300 px-2 py-1.5 text-sm text-ink outline-none focus:border-green"
          />
          <input
            type="text"
            value={valor}
            onChange={(e) => setValor(e.target.value)}
            placeholder={t.valorPh}
            className="rounded border border-neutral-300 px-2 py-1.5 text-sm text-ink outline-none focus:border-green"
          />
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
          className="mt-2 flex items-center gap-1 mx-auto text-sm text-green-ink hover:underline"
        >
          <Plus size={14} />
          {t.novo}
        </button>
      )}
    </div>
  );
}
