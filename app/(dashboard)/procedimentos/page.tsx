import { Stethoscope } from "lucide-react";
import { NewProcedimentoButton } from "@/components/procedimentos/new-procedimento-button";
import { ProcedimentosTable } from "@/components/procedimentos/procedimentos-table";
import { EmptyState } from "@/components/dashboard/empty-state";
import { createClient } from "@/lib/supabase/server";
import { getClinicaId } from "@/lib/auth/get-clinica";
import type { Procedimento } from "@/types/procedimento";

export default async function ProcedimentosPage() {
  const supabase = createClient();
  const clinicaId = await getClinicaId();

  const [{ data: rows, error }, { data: clinica, error: clinicaError }] =
    await Promise.all([
      supabase
        .from("procedimentos")
        .select(
          "id, nome, preco_venda, custo_material, custo_laboratorio, duracao_minutos, custo_hora_profissional"
        )
        .order("nome", { ascending: true }),
      supabase
        .from("clinicas")
        .select("custo_fixo_mensal, horas_uteis_mes, custo_hora_padrao")
        .eq("id", clinicaId)
        .single(),
    ]);

  if (error) {
    console.error("ProcedimentosPage: falha ao buscar procedimentos", error);
  }
  if (clinicaError) {
    console.error("ProcedimentosPage: falha ao buscar clinica", clinicaError);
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

  const custoFixoMensal =
    clinica?.custo_fixo_mensal !== null && clinica?.custo_fixo_mensal !== undefined
      ? Number(clinica.custo_fixo_mensal)
      : null;
  const horasUteisMes =
    clinica?.horas_uteis_mes !== null && clinica?.horas_uteis_mes !== undefined
      ? Number(clinica.horas_uteis_mes)
      : null;
  const custoHoraPadrao =
    clinica?.custo_hora_padrao !== null && clinica?.custo_hora_padrao !== undefined
      ? Number(clinica.custo_hora_padrao)
      : null;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-navy">Procedimentos</h1>
        <NewProcedimentoButton custoHoraPadrao={custoHoraPadrao} />
      </div>

      {procedimentos.length === 0 ? (
        <EmptyState
          icon={Stethoscope}
          title="Nenhum procedimento cadastrado"
          description="Cadastre os procedimentos que a clínica realiza com preço, duração e custos. É a partir daqui que a Althea calcula a margem real de cada atendimento."
          action={<NewProcedimentoButton custoHoraPadrao={custoHoraPadrao} />}
        />
      ) : (
        <div className="rounded-xl border border-neutral-200 bg-white shadow-sm">
          <ProcedimentosTable
            procedimentos={procedimentos}
            clinica={{ custoFixoMensal, horasUteisMes }}
          />
        </div>
      )}
    </div>
  );
}
