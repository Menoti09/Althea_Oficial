import { createClient } from "@/lib/supabase/server";
import { custoProcedimento, margemLiquida, taxaEfetivaMedia, toISODate } from "@/lib/calculos";
import { agruparPorFormaPagamento } from "@/lib/lancamentos/agregacoes";
import { getAiContextData, daysAgo } from "@/lib/ai/get-ai-context-data";
import type {
  MotorContext,
  ProcedimentoCustoContext,
  MixRecebimentoContext,
  PrecoConvenioContext,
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
    { data: conveniosRows, error: conveniosError },
    { data: precosConvenioRows, error: precosConvenioError },
  ] = await Promise.all([
    getAiContextData(),
    supabase
      .from("procedimentos")
      .select(
        "id, nome, preco_venda, custo_material, custo_laboratorio, custo_hora_profissional, duracao_minutos"
      )
      .eq("clinica_id", clinicaId),
    supabase
      .from("clinicas")
      .select(
        "custo_fixo_mensal, horas_uteis_mes, taxa_debito, taxa_credito_vista, taxa_credito_parcelado, usa_antecipacao, taxa_antecipacao, mix_dinheiro_pix, mix_debito, mix_credito_vista, mix_credito_parcelado"
      )
      .eq("id", clinicaId)
      .single(),
    supabase
      .from("lancamentos")
      .select("tipo, valor, forma_pagamento")
      .eq("clinica_id", clinicaId)
      .gte("data_lancamento", toISODate(daysAgo(30))),
    supabase.from("convenios").select("id, nome").eq("clinica_id", clinicaId),
    supabase
      .from("convenio_precos")
      .select("convenio_id, procedimento_id, valor")
      .eq("clinica_id", clinicaId),
  ]);

  if (conveniosError) {
    console.error("getMotorContext: falha ao buscar convenios", conveniosError);
  }
  if (precosConvenioError) {
    console.error("getMotorContext: falha ao buscar precos de convenio", precosConvenioError);
  }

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

  // Taxa efetiva da clinica, calculada uma vez (nao muda por procedimento).
  // Campos ausentes/nao configurados caem em 0/false — mesma convencao ja
  // usada em app/(dashboard)/procedimentos/page.tsx.
  const taxaEfetivaPercentual = taxaEfetivaMedia({
    taxa_debito: Number(clinicaRow?.taxa_debito ?? 0),
    taxa_credito_vista: Number(clinicaRow?.taxa_credito_vista ?? 0),
    taxa_credito_parcelado: Number(clinicaRow?.taxa_credito_parcelado ?? 0),
    usa_antecipacao: Boolean(clinicaRow?.usa_antecipacao ?? false),
    taxa_antecipacao: Number(clinicaRow?.taxa_antecipacao ?? 0),
    mix_dinheiro_pix: Number(clinicaRow?.mix_dinheiro_pix ?? 0),
    mix_debito: Number(clinicaRow?.mix_debito ?? 0),
    mix_credito_vista: Number(clinicaRow?.mix_credito_vista ?? 0),
    mix_credito_parcelado: Number(clinicaRow?.mix_credito_parcelado ?? 0),
  });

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

      const valorCobrado = Number(row.preco_venda);
      const { custoTaxa } = margemLiquida(valorCobrado, custo.total, taxaEfetivaPercentual);

      return {
        id: row.id,
        nome: row.nome,
        valorCobrado,
        ...custo,
        taxa: custoTaxa,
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

  const nomeConvenio = new Map<string, string>(
    (conveniosRows ?? []).map((c) => [c.id as string, c.nome as string])
  );
  const custoPorProcedimento = new Map(procedimentos.map((p) => [p.id, p]));

  const precosConvenio: PrecoConvenioContext[] = (precosConvenioRows ?? []).flatMap((row) => {
    const procedimento = custoPorProcedimento.get(row.procedimento_id);
    const convenioNome = nomeConvenio.get(row.convenio_id);
    // Sem custo calculável (overhead não configurado) não dá pra comparar.
    if (!procedimento || !convenioNome) return [];
    return [
      {
        convenioId: row.convenio_id,
        convenioNome,
        procedimentoId: procedimento.id,
        procedimentoNome: procedimento.nome,
        valorConvenio: Number(row.valor),
        custoTotal: procedimento.total,
      },
    ];
  });

  return {
    ai,
    procedimentos,
    mixRecebimento,
    precosConvenio,
  };
}
