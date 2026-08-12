import { createClient } from "@/lib/supabase/server";

export async function getClinicaId(): Promise<string> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("NAO_AUTENTICADO");

  const { data, error } = await supabase
    .from("usuarios")
    .select("clinica_id")
    .eq("id", user.id)
    .single();

  if (error || !data) throw new Error("SEM_CLINICA");
  return data.clinica_id;
}
