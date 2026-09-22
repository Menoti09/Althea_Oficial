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
