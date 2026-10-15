import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { PG_UNDEFINED_COLUMN } from "@/lib/supabase/errors";
import { sincronizarAssinatura, type Sincronizacao } from "@/lib/asaas/sincronizar";
import { papelDoRole, sanitizarModulos, type Perfil } from "@/lib/permissoes";
import { marketingLiberado } from "@/lib/planos/acesso";

/**
 * Usuário autenticado, memoizado por requisição via React `cache()`. Sem
 * isso, cada chamada a auth.getUser() (layout, página, getClinicaId, etc.)
 * disparava sua própria ida à Supabase Auth — em navegações que já
 * chamavam isso 3-4 vezes, virava a maior parte da lentidão sentida ao
 * trocar de módulo, tudo sequencial (uma espera a outra terminar).
 */
export const getAuthUser = cache(async () => {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
});

interface LinhaVinculo {
  clinica_id: string;
  role?: string | null;
  modulos?: unknown;
}

/** Da mais completa pra mais básica: sem a migration 022 (`modulos`), todo
 *  mundo continua sendo tratado como antes (dono, acesso completo). */
const COLUNAS_VINCULO = ["clinica_id, role, modulos", "clinica_id, role", "clinica_id"];

/** Vínculo do usuário logado com a clínica (clinica_id + perfil de acesso),
 *  memoizado por requisição — uma consulta a `usuarios` serve layout,
 *  página e componentes da mesma navegação. */
const getVinculo = cache(async (): Promise<{ clinicaId: string; perfil: Perfil }> => {
  const user = await getAuthUser();
  if (!user) throw new Error("NAO_AUTENTICADO");

  const supabase = createClient();
  for (const colunas of COLUNAS_VINCULO) {
    const { data, error } = await supabase.from("usuarios").select(colunas).eq("id", user.id).single();
    if (!error && data) {
      const linha = data as unknown as LinhaVinculo;
      // Sem a coluna role (banco bem antigo), o vínculo existente é o dono.
      const papel = linha.role === undefined ? "gestor" : papelDoRole(linha.role);
      const modulos =
        papel === "gestor" || linha.modulos === null || linha.modulos === undefined
          ? null
          : sanitizarModulos(linha.modulos);
      return { clinicaId: linha.clinica_id, perfil: { papel, modulos } };
    }
    if (error?.code !== PG_UNDEFINED_COLUMN) break;
  }
  throw new Error("SEM_CLINICA");
});

/** clinica_id do usuário logado, memoizado por requisição — mesmo motivo
 *  de getAuthUser: evita repetir a consulta a `usuarios` toda vez que
 *  layout/página/componente precisam do clinica_id na mesma navegação. */
export const getClinicaId = cache(async (): Promise<string> => (await getVinculo()).clinicaId);

/** Perfil de acesso (gestor ou funcionário + módulos liberados). Ver
 *  lib/permissoes.ts e lib/auth/permissoes.ts. */
export const getPerfil = cache(async (): Promise<Perfil> => (await getVinculo()).perfil);

export type ClinicaTipo = "medical" | "dental" | "both";

/** Área de atuação da clínica (clinicas.tipo) — usada pra mostrar campos
 *  específicos de odontologia (ex.: número do dente em Tratamentos) só
 *  quando fizer sentido. Também memoizada por requisição. */
export const getClinicaTipo = cache(async (): Promise<ClinicaTipo> => {
  const supabase = createClient();
  const clinicaId = await getClinicaId();

  const { data, error } = await supabase
    .from("clinicas")
    .select("tipo")
    .eq("id", clinicaId)
    .single();

  if (error || !data) return "medical";
  return data.tipo as ClinicaTipo;
});

export type PlanoEscolhido = "essencial" | "profissional";

export interface AssinaturaStatus {
  emTrial: boolean;
  trialTerminaEm: string | null;
  /** Intenção: o plano do último checkout (ou o marcado no cadastro). Não
   *  libera nada sozinho — quem chama a RPC do checkout consegue gravar. */
  planoEscolhido: PlanoEscolhido | null;
  /** O plano que o último pagamento confirmado cobre (só o webhook grava). */
  planoPago: PlanoEscolhido | null;
  /** true se ainda em trial OU se a assinatura está 'ativa' (o webhook do
   *  Asaas marca isso quando o pagamento cai). Se false, o layout
   *  redireciona pra /assinar. */
  acessoLiberado: boolean;
  statusAssinatura: "trial" | "ativa" | "inadimplente" | "cancelada";
  /** Nível de acesso que vale AGORA: assinatura paga vale na hora, mesmo no
   *  meio do teste (pagou o Essencial, tem o Essencial). Sem pagamento, o
   *  teste vale como "profissional" (menos o Marketing de relacionamento,
   *  ver `marketingLiberado`); fora do teste e sem pagamento,
   *  "essencial" — o layout já bloqueia a tela, e as rotas de API que
   *  checam só o plano (chat) não liberam nada de graça. */
  planoEfetivo: PlanoEscolhido;
  /** Marketing de relacionamento (/crm): só com o Profissional pago. O teste
   *  grátis vale como Profissional em todo o resto, mas não libera esse
   *  módulo (lib/planos/acesso.ts). */
  marketingLiberado: boolean;
  /** Resultado da consulta direta ao Asaas, quando rodou nesta requisição
   *  (assinatura criada e ainda não liberada) — ver lib/asaas/sincronizar. */
  sincronizacao: Sincronizacao | null;
}

interface LinhaAssinatura {
  trial_termina_em: string | null;
  plano_escolhido: string | null;
  status_assinatura: string | null;
  plano_pago?: string | null;
  asaas_subscription_id?: string | null;
  assinatura_atualizada_em?: string | null;
}

function comoPlano(valor: string | null | undefined): PlanoEscolhido | null {
  return valor === "essencial" || valor === "profissional" ? valor : null;
}

/** Checagem no Asaas só enquanto vale a pena: checkout feito há pouco
 *  (esperando o pagamento cair) ou teste acabado (acesso travado). Fora
 *  disso, quem assinou no começo do teste esperaria 2 chamadas ao Asaas
 *  em toda navegação por semanas — aí o webhook dá conta. */
const JANELA_SINCRONIZACAO_MS = 7 * 24 * 60 * 60 * 1000;

/** Da mais completa pra mais básica: se uma migration (021 plano_pago, 020
 *  campos do Asaas) ainda não rodou, cai pra próxima em vez de quebrar. */
const COLUNAS_ASSINATURA = [
  "trial_termina_em, plano_escolhido, status_assinatura, plano_pago, asaas_subscription_id, assinatura_atualizada_em",
  "trial_termina_em, plano_escolhido, status_assinatura, asaas_subscription_id, assinatura_atualizada_em",
  "trial_termina_em, plano_escolhido, status_assinatura",
];

async function lerLinhaAssinatura(clinicaId: string): Promise<LinhaAssinatura | null> {
  const supabase = createClient();
  for (const colunas of COLUNAS_ASSINATURA) {
    const { data, error } = await supabase.from("clinicas").select(colunas).eq("id", clinicaId).single();
    if (!error) return data as unknown as LinhaAssinatura;
    if (error.code !== PG_UNDEFINED_COLUMN) return null;
  }
  return null;
}

/** Status de assinatura/trial da clínica — memoizado por requisição. Se
 *  trial_termina_em não existir (linha antiga sem a migration 018 ainda
 *  aplicada por engano), trata como "sempre em trial" em vez de travar
 *  todo mundo por um dado ausente. */
export const getAssinaturaStatus = cache(async (): Promise<AssinaturaStatus> => {
  const clinicaId = await getClinicaId();
  const data = await lerLinhaAssinatura(clinicaId);

  if (!data || !data.trial_termina_em) {
    return {
      emTrial: true,
      trialTerminaEm: null,
      planoEscolhido: null,
      planoPago: null,
      acessoLiberado: true,
      planoEfetivo: "profissional",
      marketingLiberado: false,
      statusAssinatura: "trial",
      sincronizacao: null,
    };
  }

  const emTrial = new Date(data.trial_termina_em).getTime() > Date.now();
  let planoEscolhido = comoPlano(data.plano_escolhido);
  let statusAssinatura = (data.status_assinatura as AssinaturaStatus["statusAssinatura"] | null) ?? "trial";
  // Sem a migration 021, o plano pago é o escolhido (comportamento antigo).
  let planoPago =
    data.plano_pago !== undefined
      ? comoPlano(data.plano_pago)
      : statusAssinatura === "ativa"
        ? planoEscolhido
        : null;
  let sincronizacao: Sincronizacao | null = null;

  const subscriptionId = data.asaas_subscription_id ?? null;
  if (statusAssinatura !== "ativa" && subscriptionId) {
    const recente =
      data.assinatura_atualizada_em !== null &&
      data.assinatura_atualizada_em !== undefined &&
      Date.now() - new Date(data.assinatura_atualizada_em).getTime() < JANELA_SINCRONIZACAO_MS;
    if (recente || !emTrial) {
      sincronizacao = await sincronizarAssinatura(clinicaId, subscriptionId);
      if (sincronizacao.estado === "liberada") {
        statusAssinatura = "ativa";
        planoPago = comoPlano(sincronizacao.plano) ?? planoPago;
        planoEscolhido = planoPago ?? planoEscolhido;
      }
    }
  }

  const ativa = statusAssinatura === "ativa";
  const planoEfetivo: PlanoEscolhido = ativa ? (planoPago ?? "essencial") : emTrial ? "profissional" : "essencial";

  return {
    emTrial,
    trialTerminaEm: data.trial_termina_em,
    planoEscolhido,
    planoPago,
    acessoLiberado: emTrial || ativa,
    planoEfetivo,
    marketingLiberado: marketingLiberado({ statusAssinatura, planoEfetivo }),
    statusAssinatura,
    sincronizacao,
  };
});
