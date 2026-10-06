import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { getAuthUser, getClinicaId } from "@/lib/auth/get-clinica";
import { PacienteList } from "@/components/pacientes/paciente-list";
import { EmptyState } from "@/components/dashboard/empty-state";
import { Users } from "lucide-react";
import { NovoPacienteButton } from "@/components/pacientes/novo-paciente-button";
import { getMessages } from "@/lib/i18n/server";
import { exigirModulo } from "@/lib/auth/permissoes";

export default async function PacientesPage() {
  await exigirModulo("pacientes");
  const t = getMessages().pacientes;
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
          <h1 className="text-2xl font-extrabold tracking-tight text-ink">{t.titulo}</h1>
          <p className="text-neutral-700 text-sm mt-1">
            {t.subtitulo}
          </p>
        </div>
        <NovoPacienteButton convenios={convenios} />
      </div>

      {pacientesData.length === 0 ? (
        <EmptyState
          icon={Users}
          title={t.vazioTitulo}
          description={t.vazioTexto}
          actionLabel={t.novo}
          action={<NovoPacienteButton convenios={convenios} />}
        />
      ) : (
        <PacienteList pacientes={pacientesData} />
      )}
    </div>
  );
}
