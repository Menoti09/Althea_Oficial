import { NewProcedimentoButton } from "@/components/procedimentos/new-procedimento-button";
import { ProcedimentosTable } from "@/components/procedimentos/procedimentos-table";
import { createClient } from "@/lib/supabase/server";
import type { Procedimento } from "@/types/procedimento";

export default async function ProcedimentosPage() {
  const supabase = createClient();

  const { data: rows, error } = await supabase
    .from("procedimentos")
    .select(
      "id, nome, preco_venda, custo_material, custo_laboratorio, duracao_minutos, custo_hora_profissional"
    )
    .order("nome", { ascending: true });

  if (error) {
    console.error("ProcedimentosPage: falha ao buscar procedimentos", error);
  }

  const procedimentos: Procedimento[] = (rows ?? []).map((row) => ({
    id: row.id,
    nome: row.nome,
    precoVenda: Number(row.preco_venda),
    custoMaterial: Number(row.custo_material ?? 0),
    custoLaboratorio: Number(row.custo_laboratorio ?? 0),
    duracaoMinutos: Number(row.duracao_minutos ?? 0),
    custoHoraProfissional: Number(row.custo_hora_profissional ?? 0),
  }));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-navy">Procedimentos</h1>
        <NewProcedimentoButton />
      </div>

      <div className="rounded-xl border border-neutral-200 bg-white shadow-sm">
        <ProcedimentosTable procedimentos={procedimentos} />
      </div>
    </div>
  );
}
