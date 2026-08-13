import { ConfiguracoesForm } from "@/components/configuracoes/configuracoes-form";
import { createClient } from "@/lib/supabase/server";
import { getClinicaId } from "@/lib/auth/get-clinica";

export default async function ConfiguracoesPage() {
  const supabase = createClient();
  const clinicaId = await getClinicaId();

  const { data: clinica, error } = await supabase
    .from("clinicas")
    .select("custo_fixo_mensal, horas_uteis_mes, custo_hora_padrao")
    .eq("id", clinicaId)
    .single();

  if (error) {
    console.error("ConfiguracoesPage: falha ao buscar clinica", error);
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold text-navy">Configurações</h1>
        <p className="mt-1 text-sm text-neutral-500">
          Base de custo fixo usada para calcular a margem real de cada procedimento.
        </p>
      </div>

      <div className="max-w-xl rounded-xl border border-neutral-200 bg-white p-6 shadow-sm">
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
        />
      </div>
    </div>
  );
}
