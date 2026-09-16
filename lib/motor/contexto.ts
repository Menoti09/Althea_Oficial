import { createClient } from "@/lib/supabase/server";
import { custoProcedimento, toISODate } from "@/lib/calculos";
import { agruparPorFormaPagamento } from "@/lib/lancamentos/agregacoes";
import { getAiContextData, daysAgo } from "@/lib/ai/get-ai-context-data";
import type {
  MotorContext,
  ProcedimentoCustoContext,
  MixRecebimentoContext,
} from "@/lib/motor/types";

const FORMAS_PAGAMENTO_MIX = [
  "dinheiro_pix",
  "debito",
  "credito_vista",
  "credito_parcelado",
] as const;

export async function getMotorContext(clinicaId: string): Promise<MotorContext> {
  const supabase = createClient();

  const [
    ai,
    { data: procedimentosRows, error: procedimentosError },
    { data: clinicaRow, error: clinicaError },
    { data: lancamentos30dRows, error: lancamentosError },
  ] = await Promise.all([
    getAiContextData(),
    supabase
      .from("procedimentos")
      .select(
        "id, nome, custo_material, custo_laboratorio, custo_hora_profissional, duracao_minutos"
      )
      .eq("clinica_id", clinicaId),
    supabase
      .from("clinicas")
      .select(
        "custo_fixo_mensal, horas_uteis_mes, mix_dinheiro_pix, mix_debito, mix_credito_vista, mix_credito_parcelado"
      )
      .eq("id", clinicaId)
      .single(),
    supabase
      .from("lancamentos")
      .select("tipo, valor, forma_pagamento")
      .eq("clinica_id", clinicaId)
      .gte("data_lancamento", toISODate(daysAgo(30))),
  ]);

  if (procedimentosError) {
    console.error(
      "getMotorContext: falha ao buscar procedimentos",
      procedimentosError
    );
  }
  if (clinicaError) {
    console.error("getMotorContext: falha ao buscar clinica", clinicaError);
  }
  if (lancamentosError) {
    console.error(
      "getMotorContext: falha ao buscar lancamentos (mix 30d)",
      lancamentosError
    );
  }

  // Base de overhead da clinica pra custoProcedimento. Se a clinica nao
  // configurou (ou a query falhou), fica null/null — custoProcedimento
  // devolve null pra cada procedimento, e o array final vem vazio (decisao
  // já tomada: nao substituir por zero).
  const clinicaOverhead = {
    custo_fixo_mensal: clinicaRow?.custo_fixo_mensal ?? null,
    horas_uteis_mes: clinicaRow?.horas_uteis_mes ?? null,
  };

  const procedimentos: ProcedimentoCustoContext[] = (procedimentosRows ?? [])
    .map((row): ProcedimentoCustoContext | null => {
      const custo = custoProcedimento(
        {
          custo_material: row.custo_material,
          custo_laboratorio: row.custo_laboratorio,
          custo_hora_profissional: row.custo_hora_profissional,
          duracao_minutos: row.duracao_minutos,
        },
        clinicaOverhead
      );
      if (custo === null) return null;

      return {
        id: row.id,
        nome: row.nome,
        ...custo,
      };
    })
    .filter((item): item is ProcedimentoCustoContext => item !== null);

  const estimado: Record<string, number> = {
    dinheiro_pix: Number(clinicaRow?.mix_dinheiro_pix ?? 0),
    debito: Number(clinicaRow?.mix_debito ?? 0),
    credito_vista: Number(clinicaRow?.mix_credito_vista ?? 0),
    credito_parcelado: Number(clinicaRow?.mix_credito_parcelado ?? 0),
  };

  // Reaproveita a agregacao ja centralizada em lib/lancamentos — ela já
  // filtra por tipo "receita" e ignora forma_pagamento null no denominador.
  const mixReal = agruparPorFormaPagamento(lancamentos30dRows ?? []);
  const real: Record<string, number> = Object.fromEntries(
    FORMAS_PAGAMENTO_MIX.map((forma) => [
      forma,
      mixReal.modalidades.find((m) => m.formaPagamento === forma)?.percentual ?? 0,
    ])
  );

  const mixRecebimento: MixRecebimentoContext = { estimado, real };

  return {
    ai,
    procedimentos,
    mixRecebimento,
  };
}
