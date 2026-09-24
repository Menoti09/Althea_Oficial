import { ConfiguracoesForm, type TaxasState } from "@/components/configuracoes/configuracoes-form";
import { PlanoCard } from "@/components/configuracoes/plano-card";
import { createClient } from "@/lib/supabase/server";
import { getClinicaId, getAssinaturaStatus } from "@/lib/auth/get-clinica";
import { PG_UNDEFINED_COLUMN } from "@/lib/supabase/errors";

export default async function ConfiguracoesPage() {
  const supabase = createClient();
  const clinicaId = await getClinicaId();
  const assinaturaStatus = await getAssinaturaStatus();

  const [custoFixoResult, taxasResult] = await Promise.all([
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

  // Query A (custo fixo) é a base histórica da página — se ela falhar é um
  // erro de verdade (RLS, conexão, etc.), não um caso esperado. Sem
  // fallback silencioso: mostra erro visível em vez de renderizar o form
  // como se a clínica não tivesse nada configurado.
  if (custoFixoResult.error) {
    console.error(
      "ConfiguracoesPage: falha ao buscar custo fixo da clinica",
      custoFixoResult.error
    );

    return (
      <div className="flex flex-col gap-6">
        <h1 className="text-xl font-extrabold tracking-tight text-navy">Configurações</h1>
        <div className="rounded-xl border border-red/30 bg-red/5 p-6">
          <p className="text-sm text-red">
            Não foi possível carregar as configurações da clínica agora. Tente
            novamente em alguns instantes.
          </p>
        </div>
      </div>
    );
  }

  const clinica = custoFixoResult.data;

  // Query B (taxas de recebimento) é independente — se falhar, a clínica
  // continua podendo editar custo fixo normalmente. Distingue "migration
  // 012 ainda não rodou" (coluna não existe) de qualquer outro erro.
  let taxas: TaxasState;
  if (taxasResult.error) {
    if (taxasResult.error.code === PG_UNDEFINED_COLUMN) {
      taxas = { status: "migration_pendente" };
    } else {
      console.error(
        "ConfiguracoesPage: falha ao buscar taxas de recebimento",
        taxasResult.error
      );
      taxas = { status: "erro" };
    }
  } else {
    const t = taxasResult.data;
    taxas = {
      status: "ok",
      taxaDebito: Number(t.taxa_debito ?? 1.99),
      taxaCreditoVista: Number(t.taxa_credito_vista ?? 3.49),
      taxaCreditoParcelado: Number(t.taxa_credito_parcelado ?? 4.99),
      usaAntecipacao: Boolean(t.usa_antecipacao ?? false),
      taxaAntecipacao: Number(t.taxa_antecipacao ?? 2.0),
      mixDinheiroPix: Number(t.mix_dinheiro_pix ?? 30),
      mixDebito: Number(t.mix_debito ?? 25),
      mixCreditoVista: Number(t.mix_credito_vista ?? 25),
      mixCreditoParcelado: Number(t.mix_credito_parcelado ?? 20),
    };
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-extrabold tracking-tight text-navy">Configurações</h1>
        <p className="mt-1 text-sm text-neutral-500">
          Base de custo fixo e de taxas de recebimento usada para calcular a margem
          real de cada procedimento.
        </p>
      </div>

      <PlanoCard status={assinaturaStatus} />

      <ConfiguracoesForm
        custoFixoMensal={
          clinica?.custo_fixo_mensal !== null && clinica?.custo_fixo_mensal !== undefined
            ? Number(clinica.custo_fixo_mensal)
            : null
        }
        horasUteisMes={
          clinica?.horas_uteis_mes !== null && clinica?.horas_uteis_mes !== undefined
            ? Number(clinica.horas_uteis_mes)
            : null
        }
        custoHoraPadrao={
          clinica?.custo_hora_padrao !== null && clinica?.custo_hora_padrao !== undefined
            ? Number(clinica.custo_hora_padrao)
            : null
        }
        taxas={taxas}
      />
    </div>
  );
}
