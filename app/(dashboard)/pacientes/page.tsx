import { Users } from "lucide-react";
import { NewPacienteButton } from "@/components/pacientes/new-paciente-button";
import { PacientesList } from "@/components/pacientes/pacientes-list";
import { EmptyState } from "@/components/dashboard/empty-state";
import { createClient } from "@/lib/supabase/server";
import type { Paciente } from "@/types/paciente";

export default async function PacientesPage() {
  const supabase = createClient();

  const { data: rows } = await supabase
    .from("pacientes")
    .select("id, nome, telefone, email, data_nascimento")
    .order("nome", { ascending: true });

  const pacientes: Paciente[] = (rows ?? []).map((row) => ({
    id: row.id,
    nome: row.nome,
    telefone: row.telefone,
    email: row.email,
    dataNascimento: row.data_nascimento,
  }));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-navy">Pacientes</h1>
        <NewPacienteButton />
      </div>

      {pacientes.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Nenhum paciente cadastrado"
          description="Os pacientes aparecem aqui conforme você cria agendamentos, ou você pode cadastrar direto."
          action={<NewPacienteButton />}
        />
      ) : (
        <PacientesList pacientes={pacientes} />
      )}
    </div>
  );
}
