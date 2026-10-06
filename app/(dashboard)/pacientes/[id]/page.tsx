import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getAuthUser, getClinicaId, getClinicaTipo } from "@/lib/auth/get-clinica";
import { PacienteDetalhe } from "@/components/pacientes/paciente-detalhe";
import { exigirModulo } from "@/lib/auth/permissoes";

export default async function PacienteDetalhePage({
  params,
}: {
  params: { id: string };
}) {
  await exigirModulo("pacientes");
  const supabase = createClient();
  const user = await getAuthUser();
  if (!user) {
    redirect("/login");
  }

  const clinicaId = await getClinicaId();

  const [{ data: paciente, error }, clinicaTipo, { data: convenios, error: conveniosError }] =
    await Promise.all([
      supabase
        .from("pacientes")
        .select("id, nome, cpf, telefone, email, data_nascimento, profissao, convenio_id")
        .eq("id", params.id)
        .eq("clinica_id", clinicaId)
        .maybeSingle(),
      getClinicaTipo(),
      supabase
        .from("convenios")
        .select("id, nome")
        .eq("clinica_id", clinicaId)
        .order("nome", { ascending: true }),
    ]);

  if (error) {
    console.error("PacienteDetalhePage: falha ao buscar paciente", error);
  }
  if (conveniosError) {
    console.error("PacienteDetalhePage: falha ao buscar convenios", conveniosError);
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
        profissao: paciente.profissao || "",
        convenioId: paciente.convenio_id || "",
      }}
      clinicaTipo={clinicaTipo}
      convenios={convenios ?? []}
    />
  );
}
