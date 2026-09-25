import { AlertasMotor } from "@/components/dashboard/alertas-motor";
import { PrevisaoCaixa } from "@/components/dashboard/previsao-caixa";
import { IaChatCard } from "@/components/dashboard/ia-chat-card";
import { getClinicaId, getAssinaturaStatus } from "@/lib/auth/get-clinica";
import { getMotorContext } from "@/lib/motor/contexto";
import { executarRegras } from "@/lib/motor/executar";
import { getMessages } from "@/lib/i18n/server";

export default async function IaPage() {
  const t = getMessages().dashboard.ia;
  const clinicaId = await getClinicaId();
  const [motorContexto, assinatura] = await Promise.all([
    getMotorContext(clinicaId),
    getAssinaturaStatus(),
  ]);
  const alertas = executarRegras(motorContexto);

  const criticos = alertas.filter((a) => a.severidade === "vermelho").length;
  const atencao = alertas.filter((a) => a.severidade === "amarelo").length;
  const total = alertas.length || 1;

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-xl font-extrabold tracking-tight text-navy">{t.titulo}</h1>
        <p className="mt-0.5 text-[12.5px] text-neutral-400">
          {t.subtitulo}
        </p>
      </div>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <AlertasMotor
          alertas={alertas}
          temProcedimentosConfigurados={motorContexto.procedimentos.length > 0}
        />

        <div className="flex flex-col gap-4">
          <PrevisaoCaixa previsao={motorContexto.ai.previsao} />

          {alertas.length > 0 && (
            <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-panel">
              <h2 className="text-[14.5px] font-extrabold text-navy">{t.severidade}</h2>
              <p className="text-[11.5px] text-neutral-400">{t.noTotal(alertas.length)}</p>

              <div className="mt-4 flex flex-col gap-2.5">
                {criticos > 0 && (
                  <div>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="font-semibold text-neutral-600">{t.critico}</span>
                      <span className="font-bold text-navy">{criticos}</span>
                    </div>
                    <div className="h-[7px] overflow-hidden rounded-full bg-surface">
                      <div
                        className="h-full rounded-full bg-red"
                        style={{ width: `${(criticos / total) * 100}%` }}
                      />
                    </div>
                  </div>
                )}
                {atencao > 0 && (
                  <div>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="font-semibold text-neutral-600">{t.atencao}</span>
                      <span className="font-bold text-navy">{atencao}</span>
                    </div>
                    <div className="h-[7px] overflow-hidden rounded-full bg-surface">
                      <div
                        className="h-full rounded-full bg-amber"
                        style={{ width: `${(atencao / total) * 100}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <IaChatCard liberado={assinatura.planoEfetivo === "profissional"} />
    </div>
  );
}
