import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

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

/** clinica_id do usuário logado, memoizado por requisição — mesmo motivo
 *  de getAuthUser: evita repetir a consulta a `usuarios` toda vez que
 *  layout/página/componente precisam do clinica_id na mesma navegação. */
export const getClinicaId = cache(async (): Promise<string> => {
  const user = await getAuthUser();
  if (!user) throw new Error("NAO_AUTENTICADO");

  const supabase = createClient();
  const { data, error } = await supabase
    .from("usuarios")
    .select("clinica_id")
    .eq("id", user.id)
    .single();

  if (error || !data) throw new Error("SEM_CLINICA");
  return data.clinica_id;
});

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
  planoEscolhido: PlanoEscolhido | null;
  /** true se ainda em trial OU se a assinatura está 'ativa' (o webhook do
   *  Asaas marca isso quando o pagamento cai). Se false, o layout
   *  redireciona pra /assinar. */
  acessoLiberado: boolean;
  statusAssinatura: "trial" | "ativa" | "inadimplente" | "cancelada";
  /** Nível de acesso que vale AGORA: durante o trial é sempre
   *  "profissional" (mostra o produto inteiro) — depois, o plano escolhido
   *  de fato (essencial por padrão se nunca escolheu nenhum, pra não
   *  liberar Profissional de graça). */
  planoEfetivo: PlanoEscolhido;
}

/** Status de assinatura/trial da clínica — memoizado por requisição. Se
 *  trial_termina_em não existir (linha antiga sem a migration 018 ainda
 *  aplicada por engano), trata como "sempre em trial" em vez de travar
 *  todo mundo por um dado ausente. */
export const getAssinaturaStatus = cache(async (): Promise<AssinaturaStatus> => {
  const supabase = createClient();
  const clinicaId = await getClinicaId();

  const { data, error } = await supabase
    .from("clinicas")
    .select("trial_termina_em, plano_escolhido, status_assinatura")
    .eq("id", clinicaId)
    .single();

  if (error || !data || !data.trial_termina_em) {
    return {
      emTrial: true,
      trialTerminaEm: null,
      planoEscolhido: null,
      acessoLiberado: true,
      planoEfetivo: "profissional",
      statusAssinatura: "trial",
    };
  }

  const emTrial = new Date(data.trial_termina_em).getTime() > Date.now();
  const planoEscolhido = (data.plano_escolhido as PlanoEscolhido | null) ?? null;
  const ativa = data.status_assinatura === "ativa";

  return {
    emTrial,
    trialTerminaEm: data.trial_termina_em,
    planoEscolhido,
    acessoLiberado: emTrial || ativa,
    planoEfetivo: emTrial ? "profissional" : (planoEscolhido ?? "essencial"),
    statusAssinatura: (data.status_assinatura as AssinaturaStatus["statusAssinatura"]) ?? "trial",
  };
});
