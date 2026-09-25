"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import { ClipboardList, Plus } from "lucide-react";
import { createTratamento, updateTratamentoStatus } from "@/app/(dashboard)/pacientes/tratamentos-actions";
import { todaySP } from "@/lib/calculos";
import { formatDateBR } from "@/lib/format";
import type { ClinicaTipo } from "@/lib/auth/get-clinica";
import { useT, useTraduzErro } from "@/components/i18n/i18n-provider";

interface Tratamento {
  id: string;
  descricao: string;
  dente: string | null;
  status: "planejado" | "em_andamento" | "concluido";
  data: string;
}

interface Procedimento {
  id: string;
  nome: string;
}

const STATUS_CLASSES: Record<Tratamento["status"], string> = {
  planejado: "bg-amber/10 text-amber",
  em_andamento: "bg-navy/[0.06] text-navy",
  concluido: "bg-green/10 text-green-dark",
};

interface TratamentosTabProps {
  pacienteId: string;
  /** Só mostra o campo "dente" quando a clínica é odontológica ou mista. */
  clinicaTipo: ClinicaTipo;
}

export function TratamentosTab({ pacienteId, clinicaTipo }: TratamentosTabProps) {
  const { pacientes: tp } = useT();
  const t = tp.tratamentos;
  const STATUS_LABEL = t.status;
  const tr = useTraduzErro();
  const mostrarDente = clinicaTipo === "dental" || clinicaTipo === "both";

  const [tratamentos, setTratamentos] = useState<Tratamento[]>([]);
  const [procedimentos, setProcedimentos] = useState<Procedimento[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [descricao, setDescricao] = useState("");
  const [procedimentoId, setProcedimentoId] = useState("");
  const [dente, setDente] = useState("");
  const [data, setData] = useState(todaySP());
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchTratamentos = useCallback(async () => {
    const supabase = createClient();
    const { data: rows, error: fetchError } = await supabase
      .from("tratamentos")
      .select("id, descricao, dente, status, data")
      .eq("paciente_id", pacienteId)
      .order("data", { ascending: false });

    if (fetchError) {
      console.error("TratamentosTab: falha ao buscar tratamentos", fetchError);
    } else {
      setTratamentos(rows || []);
    }
    setLoading(false);
  }, [pacienteId]);

  useEffect(() => {
    fetchTratamentos();
  }, [fetchTratamentos]);

  useEffect(() => {
    async function fetchProcedimentos() {
      const supabase = createClient();
      const { data: rows, error: fetchError } = await supabase
        .from("procedimentos")
        .select("id, nome")
        .order("nome", { ascending: true });

      if (fetchError) {
        console.error("TratamentosTab: falha ao buscar procedimentos", fetchError);
        return;
      }
      setProcedimentos(rows || []);
    }
    fetchProcedimentos();
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!descricao.trim()) {
      setError(tr("Informe uma descrição."));
      return;
    }

    setIsSubmitting(true);
    const result = await createTratamento({
      pacienteId,
      descricao: descricao.trim(),
      procedimentoId: procedimentoId || null,
      dente: mostrarDente ? dente : null,
      data,
    });
    setIsSubmitting(false);

    if (result.error) {
      setError(result.error);
      return;
    }

    setDescricao("");
    setProcedimentoId("");
    setDente("");
    setData(todaySP());
    setFormOpen(false);
    await fetchTratamentos();
  }

  async function handleStatusChange(id: string, status: Tratamento["status"]) {
    const anterior = tratamentos.find((t) => t.id === id)?.status;
    // Atualiza a cor/valor do seletor na hora, antes da resposta do servidor
    // — sem isso, o select só refletia a mudança depois de dois round-trips
    // (updateTratamentoStatus + fetchTratamentos), parecendo travado.
    setTratamentos((prev) => prev.map((t) => (t.id === id ? { ...t, status } : t)));

    const result = await updateTratamentoStatus(id, status);
    if (result.error && anterior) {
      setTratamentos((prev) =>
        prev.map((t) => (t.id === id ? { ...t, status: anterior } : t))
      );
    }
  }

  if (loading) return <p className="text-sm text-neutral-500">{tp.carregando}</p>;

  return (
    <div className="space-y-2">
      {tratamentos.length === 0 ? (
        <div className="text-center py-4">
          <ClipboardList size={32} className="mx-auto text-neutral-300 mb-2" />
          <p className="text-sm text-neutral-500">{t.vazio}</p>
        </div>
      ) : (
        tratamentos.map((t) => (
          <div key={t.id} className="p-3 bg-white rounded border border-neutral-200">
            <div className="flex items-center justify-between gap-2">
              <p className="font-medium text-sm text-navy">
                {t.descricao}
                {t.dente && (
                  <span className="ml-2 rounded bg-navy/[0.06] px-1.5 py-0.5 text-xs font-medium text-navy">
                    {tp.tratamentos.dente(t.dente)}
                  </span>
                )}
              </p>
              <span className="whitespace-nowrap text-xs text-neutral-400">
                {formatDateBR(t.data)}
              </span>
            </div>
            <select
              value={t.status}
              onChange={(e) =>
                handleStatusChange(t.id, e.target.value as Tratamento["status"])
              }
              className={`mt-2 rounded px-2 py-1 text-xs font-medium outline-none ${STATUS_CLASSES[t.status]}`}
            >
              <option value="planejado">{STATUS_LABEL.planejado}</option>
              <option value="em_andamento">{STATUS_LABEL.em_andamento}</option>
              <option value="concluido">{STATUS_LABEL.concluido}</option>
            </select>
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
            placeholder={t.descricaoPh}
            className="rounded border border-neutral-300 px-2 py-1.5 text-sm text-navy outline-none focus:border-green"
          />

          <div className="grid grid-cols-2 gap-2">
            <select
              value={procedimentoId}
              onChange={(e) => setProcedimentoId(e.target.value)}
              className="rounded border border-neutral-300 px-2 py-1.5 text-sm text-navy outline-none focus:border-green"
            >
              <option value="">{t.procedimentoOpcional}</option>
              {procedimentos.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nome}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={data}
              onChange={(e) => setData(e.target.value)}
              className="rounded border border-neutral-300 px-2 py-1.5 text-sm text-navy outline-none focus:border-green"
            />
          </div>

          {mostrarDente && (
            <input
              type="text"
              value={dente}
              onChange={(e) => setDente(e.target.value)}
              placeholder={t.dentePh}
              className="rounded border border-neutral-300 px-2 py-1.5 text-sm text-navy outline-none focus:border-green"
            />
          )}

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
