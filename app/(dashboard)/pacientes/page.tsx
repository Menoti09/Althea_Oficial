import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { getAuthUser, getClinicaId } from "@/lib/auth/get-clinica";
import { PacienteList } from "@/components/pacientes/paciente-list";
import { EmptyState } from "@/components/dashboard/empty-state";
import { Users } from "lucide-react";
import { NovoPacienteButton } from "@/components/pacientes/novo-paciente-button";

export default async function PacientesPage() {
  const supabase = createClient();
  const user = await getAuthUser();
  if (!user) {
    redirect("/login");
  }

  const clinicaId = await getClinicaId();

  const [{ data: pacientes, error }, { data: conveniosRows, error: conveniosError }] =
    await Promise.all([
      supabase
        .from("pacientes")
        .select("id, nome")
        .eq("clinica_id", clinicaId)
        .order("nome", { ascending: true }),
      supabase
        .from("convenios")
        .select("id, nome")
        .eq("clinica_id", clinicaId)
        .order("nome", { ascending: true }),
    ]);

  if (error) {
    console.error("Erro ao buscar pacientes:", error);
  }
  if (conveniosError) {
    console.error("Erro ao buscar convenios:", conveniosError);
  }

  const pacientesData = pacientes ?? [];
  const convenios = conveniosRows ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-navy">Pacientes</h1>
          <p className="text-neutral-700 text-sm mt-1">
            Gerencie seus pacientes, orçamentos e débitos
          </p>
        </div>
        <NovoPacienteButton convenios={convenios} />
      </div>

      {pacientesData.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Nenhum paciente registrado"
          description="Comece adicionando um novo paciente para gerenciar orçamentos e débitos."
          actionLabel="Novo paciente"
          action={<NovoPacienteButton convenios={convenios} />}
        />
      ) : (
        <PacienteList pacientes={pacientesData} />
      )}
    </div>
  );
}
