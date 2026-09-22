import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { getClinicaId } from "@/lib/auth/get-clinica";
import { PacienteList } from "@/components/pacientes/paciente-list";
import { EmptyState } from "@/components/dashboard/empty-state";
import { Users } from "lucide-react";
import { NovoPacienteButton } from "@/components/pacientes/novo-paciente-button";

interface PacienteRow {
  id: string;
  nome: string;
  cpf: string | null;
  telefone: string | null;
  email: string | null;
}

export default async function PacientesPage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }

  const clinicaId = await getClinicaId();

  const { data: pacientes, error } = await supabase
    .from("pacientes")
    .select("id, nome, cpf, telefone, email, created_at")
    .eq("clinica_id", clinicaId)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Erro ao buscar pacientes:", error);
  }

  const pacientesData = (pacientes || []).map((p: PacienteRow) => ({
    id: p.id,
    nome: p.nome,
    cpf: p.cpf || "",
    telefone: p.telefone || "",
    email: p.email || "",
  }));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-navy">Pacientes</h1>
          <p className="text-neutral-700 text-sm mt-1">
            Gerencie seus pacientes, orçamentos e débitos
          </p>
        </div>
        <NovoPacienteButton />
      </div>

      {pacientesData.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Nenhum paciente registrado"
          description="Comece adicionando um novo paciente para gerenciar orçamentos e débitos."
          actionLabel="Novo paciente"
          action={<NovoPacienteButton />}
        />
      ) : (
        <PacienteList pacientes={pacientesData} />
      )}
    </div>
  );
}