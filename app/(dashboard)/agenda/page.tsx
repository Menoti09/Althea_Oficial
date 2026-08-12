import { AgendaBoard } from "@/components/agenda/agenda-board";
import { createClient } from "@/lib/supabase/server";
import type { Agendamento } from "@/types/agendamento";

export default async function AgendaPage() {
  const supabase = createClient();

  const [
    { data: agendamentoRows, error: agendamentosError },
    { data: pacienteRows, error: pacientesError },
    { data: procedimentoRows, error: procedimentosError },
  ] = await Promise.all([
    supabase
      .from("agendamentos")
      .select("id, data_hora, status, valor_cobrado, paciente_id, procedimento_id")
      .order("data_hora", { ascending: true }),
    supabase.from("pacientes").select("id, nome").order("nome", { ascending: true }),
    supabase
      .from("procedimentos")
      .select("id, nome, preco_venda")
      .order("nome", { ascending: true }),
  ]);

  if (agendamentosError) {
    console.error("AgendaPage: falha ao buscar agendamentos", agendamentosError);
  }
  if (pacientesError) {
    console.error("AgendaPage: falha ao buscar pacientes", pacientesError);
  }
  if (procedimentosError) {
    console.error("AgendaPage: falha ao buscar procedimentos", procedimentosError);
  }

  const pacientes = (pacienteRows ?? []).map((row) => ({
    id: row.id,
    nome: row.nome,
  }));

  const procedimentos = (procedimentoRows ?? []).map((row) => ({
    id: row.id,
    nome: row.nome,
    precoVenda: Number(row.preco_venda),
  }));

  // Resolvido via lookup manual, não via embed `pacientes(nome)`/`procedimentos(nome)`
  // do PostgREST — o embed falha silenciosamente (RLS na tabela relacionada
  // bloqueando o join para linhas com clinica_id = auth.uid()). Como já
  // buscamos as duas listas de qualquer forma pros selects, reaproveitamos.
  const pacienteNomeById = new Map(pacientes.map((p) => [p.id, p.nome]));
  const procedimentoNomeById = new Map(procedimentos.map((p) => [p.id, p.nome]));

  const agendamentos: Agendamento[] = (agendamentoRows ?? []).map((row) => ({
    id: row.id,
    pacienteId: row.paciente_id,
    pacienteNome: pacienteNomeById.get(row.paciente_id) ?? "Paciente removido",
    procedimentoId: row.procedimento_id,
    procedimentoNome: row.procedimento_id
      ? procedimentoNomeById.get(row.procedimento_id) ?? null
      : null,
    dataHora: row.data_hora,
    status: row.status,
    valorCobrado: row.valor_cobrado === null ? null : Number(row.valor_cobrado),
  }));

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold text-navy">Agenda</h1>

      <AgendaBoard
        agendamentos={agendamentos}
        pacientes={pacientes}
        procedimentos={procedimentos}
      />
    </div>
  );
}
