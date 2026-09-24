"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import { FileText, Plus, Check, X } from "lucide-react";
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
      setError("Informe uma descrição.");
      return;
    }
    if (!Number.isFinite(valorNumerico) || valorNumerico <= 0) {
      setError("Informe um valor válido.");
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

  if (loading) return <p className="text-sm text-neutral-500">Carregando...</p>;

  return (
    <div className="space-y-2">
      {orcamentos.length === 0 ? (
        <div className="text-center py-4">
          <FileText size={32} className="mx-auto text-neutral-300 mb-2" />
          <p className="text-sm text-neutral-500">Nenhum orçamento registrado</p>
        </div>
      ) : (
        orcamentos.map((orc) => (
          <div key={orc.id} className="p-3 bg-white rounded border border-neutral-200">
            <p className="font-medium text-sm text-navy">{orc.descricao}</p>
            <div className="flex justify-between items-center mt-2 text-sm">
              <span
                className={`px-2 py-1 rounded text-xs font-medium ${
                  orc.status === "aprovado"
                    ? "bg-green/10 text-green"
                    : orc.status === "aberto"
                      ? "bg-amber/10 text-amber"
                      : "bg-neutral-100 text-neutral-600"
                }`}
              >
                {orc.status}
              </span>
              <span className="font-bold text-navy">R$ {orc.valor_total.toFixed(2)}</span>
            </div>
            {orc.status === "aberto" && (
              <div className="mt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => handleStatusChange(orc.id, "aprovado")}
                  className="flex items-center gap-1 rounded bg-green/10 px-2 py-1 text-xs font-medium text-green hover:bg-green/20"
                >
                  <Check size={12} />
                  Aprovar
                </button>
                <button
                  type="button"
                  onClick={() => handleStatusChange(orc.id, "recusado")}
                  className="flex items-center gap-1 rounded bg-red/10 px-2 py-1 text-xs font-medium text-red hover:bg-red/20"
                >
                  <X size={12} />
                  Recusar
                </button>
              </div>
            )}
          </div>
        ))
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
            placeholder="Descrição (ex.: Tratamento ortodôntico)"
            className="rounded border border-neutral-300 px-2 py-1.5 text-sm text-navy outline-none focus:border-green"
          />
          <input
            type="text"
            value={valor}
            onChange={(e) => setValor(e.target.value)}
            placeholder="Valor (R$)"
            className="rounded border border-neutral-300 px-2 py-1.5 text-sm text-navy outline-none focus:border-green"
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
              {isSubmitting ? "Salvando..." : "Salvar orçamento"}
            </button>
            <button
              type="button"
              onClick={() => {
                setFormOpen(false);
                setError(null);
              }}
              className="rounded px-3 py-1.5 text-xs font-medium text-neutral-500 hover:text-neutral-700"
            >
              Cancelar
            </button>
          </div>
        </form>
      ) : (
        <button
          onClick={() => setFormOpen(true)}
          className="mt-2 flex items-center gap-1 mx-auto text-sm text-green hover:underline"
        >
          <Plus size={14} />
          Novo orçamento
        </button>
      )}
    </div>
  );
}
