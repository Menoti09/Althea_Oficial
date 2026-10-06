import { Stethoscope } from "lucide-react";
import { NewProcedimentoButton } from "@/components/procedimentos/new-procedimento-button";
import { ProcedimentosTable } from "@/components/procedimentos/procedimentos-table";
import { EmptyState } from "@/components/dashboard/empty-state";
import { createClient } from "@/lib/supabase/server";
import { getClinicaId } from "@/lib/auth/get-clinica";
import { taxaEfetivaMedia } from "@/lib/calculos";
import { PG_UNDEFINED_COLUMN } from "@/lib/supabase/errors";
import type { Procedimento } from "@/types/procedimento";
import { getMessages } from "@/lib/i18n/server";
import { exigirModulo } from "@/lib/auth/permissoes";

export default async function ProcedimentosPage() {
  await exigirModulo("procedimentos");
  const t = getMessages().procedimentos;
  const supabase = createClient();
  const clinicaId = await getClinicaId();

  const [
    { data: rows, error },
    { data: clinica, error: clinicaError },
    { data: taxasRow, error: taxasError },
  ] = await Promise.all([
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
    supabase
      .from("clinicas")
      .select(
        "taxa_debito, taxa_credito_vista, taxa_credito_parcelado, usa_antecipacao, taxa_antecipacao, mix_dinheiro_pix, mix_debito, mix_credito_vista, mix_credito_parcelado"
      )
      .eq("id", clinicaId)
      .single(),
  ]);

  if (error) {
    console.error("ProcedimentosPage: falha ao buscar procedimentos", error);
  }
  if (clinicaError) {
    console.error("ProcedimentosPage: falha ao buscar clinica", clinicaError);
  }

  // Taxas de recebimento (migration 012) são opcionais aqui: se a coluna
  // ainda não existir nesse banco, a tabela só deixa de mostrar a margem
  // líquida — não quebra a página nem finge taxa 0%.
  let taxaEfetivaPercentual: number | null = null;
  if (taxasError) {
    if (taxasError.code !== PG_UNDEFINED_COLUMN) {
      console.error(
        "ProcedimentosPage: falha ao buscar taxas de recebimento",
        taxasError
      );
    }
  } else if (taxasRow) {
    taxaEfetivaPercentual = taxaEfetivaMedia({
      taxa_debito: Number(taxasRow.taxa_debito ?? 0),
      taxa_credito_vista: Number(taxasRow.taxa_credito_vista ?? 0),
      taxa_credito_parcelado: Number(taxasRow.taxa_credito_parcelado ?? 0),
      usa_antecipacao: Boolean(taxasRow.usa_antecipacao ?? false),
      taxa_antecipacao: Number(taxasRow.taxa_antecipacao ?? 0),
      mix_dinheiro_pix: Number(taxasRow.mix_dinheiro_pix ?? 0),
      mix_debito: Number(taxasRow.mix_debito ?? 0),
      mix_credito_vista: Number(taxasRow.mix_credito_vista ?? 0),
      mix_credito_parcelado: Number(taxasRow.mix_credito_parcelado ?? 0),
    });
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight text-ink">{t.titulo}</h1>
        <NewProcedimentoButton custoHoraPadrao={custoHoraPadrao} />
      </div>

      {procedimentos.length === 0 ? (
        <EmptyState
          icon={Stethoscope}
          title={t.vazioTitulo}
          description={t.vazioTexto}
          action={<NewProcedimentoButton custoHoraPadrao={custoHoraPadrao} />}
        />
      ) : (
        <div className="glass-card rounded-2xl shadow-panel">
          <ProcedimentosTable
            procedimentos={procedimentos}
            clinica={{ custoFixoMensal, horasUteisMes }}
            taxaEfetivaPercentual={taxaEfetivaPercentual}
          />
        </div>
      )}
    </div>
  );
}
