import Link from "next/link";
import { AlertasMotor } from "@/components/dashboard/alertas-motor";
import { PrevisaoCaixa } from "@/components/dashboard/previsao-caixa";
import { IaChatCard } from "@/components/dashboard/ia-chat-card";
import { ConsultoriaPlanos } from "@/components/dashboard/consultoria-planos";
import { getClinicaId, getAssinaturaStatus } from "@/lib/auth/get-clinica";
import { exigirModulo } from "@/lib/auth/permissoes";
import { getMotorContext } from "@/lib/motor/contexto";
import { executarRegras } from "@/lib/motor/executar";
import { contarAtendimentos, DIAS_PERIODO_CONSULTORIA, montarPlanos } from "@/lib/consultoria/plano-acao";
import { daysAgo } from "@/lib/ai/get-ai-context-data";
import { createClient } from "@/lib/supabase/server";
import { buscarTodas } from "@/lib/supabase/paginar";
import { getMessages } from "@/lib/i18n/server";
import { moduloDaPagina } from "@/lib/navegacao";
import { podeAcessar } from "@/lib/permissoes";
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
    await exigirModulo("chat");
    const assinatura = await getAssinaturaStatus();
    return (
      <div className="flex flex-col gap-5">
        <Cabecalho titulo={nav.modulos.chat} subtitulo={t.chatSub} />
        <IaChatCard liberado={assinatura.planoEfetivo === "profissional"} tela />
      </div>
    );
  }

  if (modulo === "consultoria") {
    return <Consultoria />;
  }

  const perfil = await exigirModulo(modulo === "previsao" ? "previsao" : "radar");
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
        <div className="flex flex-col gap-3 xl:col-span-2">
          <AlertasMotor
            alertas={alertas}
            temProcedimentosConfigurados={motorContexto.procedimentos.length > 0}
          />
          {alertas.length > 0 && podeAcessar(perfil, "consultoria") && (
            <Link
              href="/ia?modulo=consultoria"
              className="self-start text-[13px] font-bold text-green-ink hover:underline"
            >
              {messages.dashboard.consultoria.verPlano}
            </Link>
          )}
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
                  className="h-full bg-alert"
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

/** Consultoria: o diagnóstico do Radar (+ previsão de caixa) virado em plano
 *  de ação, com o volume de atendimentos de cada procedimento pra mostrar o
 *  tamanho real do problema. */
async function Consultoria() {
  const perfil = await exigirModulo("consultoria");
  const messages = getMessages();
  const supabase = createClient();
  const clinicaId = await getClinicaId();
  const desde = daysAgo(DIAS_PERIODO_CONSULTORIA).toISOString();

  const [motorContexto, atendimentos] = await Promise.all([
    getMotorContext(clinicaId),
    buscarTodas<{ procedimento_id: string | null }>((de, ate) =>
      supabase
        .from("agendamentos")
        .select("procedimento_id")
        .eq("status", "realizado")
        .gte("data_hora", desde)
        .order("id", { ascending: true })
        .range(de, ate)
    ),
  ]);

  if (atendimentos.error) {
    console.error("Consultoria: falha ao contar atendimentos", atendimentos.error);
  }

  const planos = montarPlanos({
    alertas: executarRegras(motorContexto),
    contexto: motorContexto,
    atendimentosPorProcedimento: contarAtendimentos(atendimentos.data),
  });

  return (
    <div className="flex flex-col gap-5">
      <Cabecalho titulo={messages.shell.nav.modulos.consultoria} subtitulo={messages.dashboard.consultoria.sub} />
      <ConsultoriaPlanos
        planos={planos}
        temProcedimentosConfigurados={motorContexto.procedimentos.length > 0}
        destinosLiberados={{
          procedimentos: podeAcessar(perfil, "procedimentos"),
          convenios: podeAcessar(perfil, "convenios"),
          custos: podeAcessar(perfil, "custos"),
          financeiro: podeAcessar(perfil, "lancamentos"),
        }}
      />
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
