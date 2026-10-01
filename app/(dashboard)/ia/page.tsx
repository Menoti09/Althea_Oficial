import { AlertasMotor } from "@/components/dashboard/alertas-motor";
import { PrevisaoCaixa } from "@/components/dashboard/previsao-caixa";
import { IaChatCard } from "@/components/dashboard/ia-chat-card";
import { getClinicaId, getAssinaturaStatus } from "@/lib/auth/get-clinica";
import { getMotorContext } from "@/lib/motor/contexto";
import { executarRegras } from "@/lib/motor/executar";
import { getMessages } from "@/lib/i18n/server";
import { moduloDaPagina } from "@/lib/navegacao";
import { cn } from "@/lib/utils";

interface IaPageProps {
  searchParams: { modulo?: string | string[] };
}

export default async function IaPage({ searchParams }: IaPageProps) {
  const messages = getMessages();
  const t = messages.dashboard.ia;
  const nav = messages.shell.nav;
  const modulo = moduloDaPagina("/ia", searchParams.modulo);

  if (modulo === "chat") {
    const assinatura = await getAssinaturaStatus();
    return (
      <div className="flex flex-col gap-5">
        <Cabecalho titulo={nav.modulos.chat} subtitulo={t.chatSub} />
        <IaChatCard liberado={assinatura.planoEfetivo === "profissional"} tela />
      </div>
    );
  }

  const clinicaId = await getClinicaId();
  const motorContexto = await getMotorContext(clinicaId);

  if (modulo === "previsao") {
    return (
      <div className="flex flex-col gap-5">
        <Cabecalho titulo={nav.modulos.previsao} subtitulo={messages.dashboard.previsao.sub} />
        <PrevisaoCaixa previsao={motorContexto.ai.previsao} destaque />
      </div>
    );
  }

  const alertas = executarRegras(motorContexto);
  const criticos = alertas.filter((a) => a.severidade === "vermelho").length;
  const atencao = alertas.filter((a) => a.severidade === "amarelo").length;
  const total = alertas.length || 1;

  return (
    <div className="flex flex-col gap-5">
      <Cabecalho titulo={nav.modulos.radar} subtitulo={t.subtitulo} />

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <AlertasMotor
            alertas={alertas}
            temProcedimentosConfigurados={motorContexto.procedimentos.length > 0}
          />
        </div>

        <div className="flex flex-col gap-5">
          {alertas.length > 0 && (
            <div className="glass-card rounded-2xl p-5 shadow-panel">
              <h2 className="text-[14.5px] font-extrabold text-ink">{t.severidade}</h2>
              <p className="text-[11.5px] text-neutral-400">{t.noTotal(alertas.length)}</p>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <ContagemSeveridade rotulo={t.critico} valor={criticos} tint="tint-alert" />
                <ContagemSeveridade rotulo={t.atencao} valor={atencao} tint="tint-amber" />
              </div>

              <div className="mt-4 flex h-2 overflow-hidden rounded-full bg-ink/[0.08]">
                <div
                  className="h-full bg-alert shadow-[0_0_10px_rgb(var(--alert))]"
                  style={{ width: `${(criticos / total) * 100}%` }}
                />
                <div className="h-full bg-amber" style={{ width: `${(atencao / total) * 100}%` }} />
              </div>
            </div>
          )}

          <PrevisaoCaixa previsao={motorContexto.ai.previsao} />
        </div>
      </div>
    </div>
  );
}

function Cabecalho({ titulo, subtitulo }: { titulo: string; subtitulo: string }) {
  return (
    <div>
      <h1 className="text-2xl font-extrabold tracking-tight text-ink">{titulo}</h1>
      <p className="mt-1 text-[13px] text-neutral-400">{subtitulo}</p>
    </div>
  );
}

function ContagemSeveridade({ rotulo, valor, tint }: { rotulo: string; valor: number; tint: string }) {
  return (
    <div className={cn("glass-tint rounded-xl p-3.5", tint)}>
      <p className="text-xs font-semibold text-neutral-500">{rotulo}</p>
      <p className="mt-1 text-[26px] font-extrabold leading-none text-[rgb(var(--tint))] tabular-nums">{valor}</p>
    </div>
  );
}
