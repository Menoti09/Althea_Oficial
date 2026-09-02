"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { FileText, Plus } from "lucide-react";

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

  useEffect(() => {
    const fetchOrcamentos = async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("orcamentos")
        .select("id, descricao, valor_total, status, created_at")
        .eq("paciente_id", pacienteId)
        .order("created_at", { ascending: false });

      if (!error) {
        setOrcamentos(data || []);
      }
      setLoading(false);
    };

    fetchOrcamentos();
  }, [pacienteId]);

  if (loading) return <p className="text-sm text-neutral-500">Carregando...</p>;
  if (orcamentos.length === 0) {
    return (
      <div className="text-center py-4">
        <FileText size={32} className="mx-auto text-neutral-300 mb-2" />
        <p className="text-sm text-neutral-500">Nenhum orçamento registrado</p>
        <button className="mt-2 flex items-center gap-1 mx-auto text-sm text-green hover:underline">
          <Plus size={14} />
          Novo orçamento
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {orcamentos.map((orc) => (
        <div key={orc.id} className="p-3 bg-white rounded border border-neutral-200">
          <p className="font-medium text-sm text-navy">{orc.descricao}</p>
          <div className="flex justify-between items-center mt-2 text-sm">
            <span className={`px-2 py-1 rounded text-xs font-medium ${
              orc.status === "aprovado" ? "bg-green/10 text-green" :
              orc.status === "aberto" ? "bg-amber/10 text-amber" :
              "bg-neutral-100 text-neutral-600"
            }`}>
              {orc.status}
            </span>
            <span className="font-bold text-navy">R$ {orc.valor_total.toFixed(2)}</span>
          </div>
        </div>
      ))}
    </div>
  );
}