"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Receipt, Plus } from "lucide-react";

interface Debito {
  id: string;
  descricao: string;
  valor: number;
  data_vencimento: string | null;
  saldo_aberto: number;
}

export function DebitosTab({ pacienteId }: { pacienteId: string }) {
  const [debitos, setDebitos] = useState<Debito[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDebitos = async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("debitos")
        .select("id, descricao, valor, data_vencimento, saldo_aberto")
        .eq("paciente_id", pacienteId)
        .order("data_vencimento", { ascending: true });

      if (!error) {
        setDebitos(data || []);
      }
      setLoading(false);
    };

    fetchDebitos();
  }, [pacienteId]);

  if (loading) return <p className="text-sm text-neutral-500">Carregando...</p>;
  if (debitos.length === 0) {
    return (
      <div className="text-center py-4">
        <Receipt size={32} className="mx-auto text-neutral-300 mb-2" />
        <p className="text-sm text-neutral-500">Nenhum débito registrado</p>
        <button className="mt-2 flex items-center gap-1 mx-auto text-sm text-green hover:underline">
          <Plus size={14} />
          Novo débito
        </button>
      </div>
    );
  }

  const totalDebito = debitos.reduce((sum, d) => sum + d.saldo_aberto, 0);

  return (
    <div className="space-y-2">
      {debitos.map((debito) => (
        <div key={debito.id} className="p-3 bg-white rounded border border-neutral-200">
          <p className="font-medium text-sm text-navy">{debito.descricao}</p>
          <div className="flex justify-between items-center mt-2 text-sm">
            <span className="text-neutral-500">
              {debito.data_vencimento ? new Date(debito.data_vencimento).toLocaleDateString("pt-BR") : "Sem vencimento"}
            </span>
            <span className="font-bold text-red-600">R$ {debito.saldo_aberto.toFixed(2)}</span>
          </div>
        </div>
      ))}
      <div className="mt-4 pt-3 border-t border-neutral-200">
        <div className="flex justify-between items-center">
          <span className="font-medium text-navy">Total em débito</span>
          <span className="font-bold text-lg text-red-600">R$ {totalDebito.toFixed(2)}</span>
        </div>
      </div>
    </div>
  );
}