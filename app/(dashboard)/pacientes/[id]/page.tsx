import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getAuthUser, getClinicaId, getClinicaTipo } from "@/lib/auth/get-clinica";
import { PacienteDetalhe } from "@/components/pacientes/paciente-detalhe";

export default async function PacienteDetalhePage({
  params,
}: {
  params: { id: string };
}) {
  const supabase = createClient();
  const user = await getAuthUser();
  if (!user) {
    redirect("/login");
  }

  const clinicaId = await getClinicaId();

  const [{ data: paciente, error }, clinicaTipo] = await Promise.all([
    supabase
      .from("pacientes")
      .select("id, nome, cpf, telefone, email, data_nascimento, convenio")
      .eq("id", params.id)
      .eq("clinica_id", clinicaId)
      .maybeSingle(),
    getClinicaTipo(),
  ]);

  if (error) {
    console.error("PacienteDetalhePage: falha ao buscar paciente", error);
  }

  if (!paciente) {
    notFound();
  }

  return (
    <PacienteDetalhe
      paciente={{
        id: paciente.id,
        nome: paciente.nome,
        cpf: paciente.cpf || "",
        telefone: paciente.telefone || "",
        email: paciente.email || "",
        dataNascimento: paciente.data_nascimento || "",
        convenio: paciente.convenio || "",
      }}
      clinicaTipo={clinicaTipo}
    />
  );
}
