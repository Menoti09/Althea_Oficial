import { AgendaBoard } from "@/components/agenda/agenda-board";
import { createClient } from "@/lib/supabase/server";
import type { Agendamento, PacienteOption, ProcedimentoOption } from "@/types/agendamento";
import { getMessages } from "@/lib/i18n/server";
import { exigirModulo } from "@/lib/auth/permissoes";

export default async function AgendaPage() {
  await exigirModulo("agenda");
  const supabase = createClient();

  const [
    { data: agendamentoRows, error: agendamentosError },
    { data: pacienteRows, error: pacientesError },
    { data: procedimentoRows, error: procedimentosError },
    { data: precoConvenioRows, error: precosConvenioError },
  ] = await Promise.all([
    supabase
      .from("agendamentos")
      .select("id, data_hora, status, valor_cobrado, paciente_id, procedimento_id")
      .order("data_hora", { ascending: true }),
    supabase.from("pacientes").select("id, nome, convenio_id").order("nome", { ascending: true }),
    supabase
      .from("procedimentos")
      .select("id, nome, preco_venda")
      .order("nome", { ascending: true }),
    supabase.from("convenio_precos").select("convenio_id, procedimento_id, valor"),
  ]);

  if (precosConvenioError) {
    console.error("AgendaPage: falha ao buscar precos de convenio", precosConvenioError);
  }

  if (agendamentosError) {
    console.error("AgendaPage: falha ao buscar agendamentos", agendamentosError);
  }
  if (pacientesError) {
    console.error("AgendaPage: falha ao buscar pacientes", pacientesError);
  }
  if (procedimentosError) {
    console.error("AgendaPage: falha ao buscar procedimentos", procedimentosError);
  }

  const pacientes: PacienteOption[] = (pacienteRows ?? []).map((row) => ({
    id: row.id,
    nome: row.nome,
    convenioId: row.convenio_id ?? null,
  }));

  const precosPorProcedimento = new Map<string, Record<string, number>>();
  for (const row of precoConvenioRows ?? []) {
    const precos = precosPorProcedimento.get(row.procedimento_id) ?? {};
    precos[row.convenio_id] = Number(row.valor);
    precosPorProcedimento.set(row.procedimento_id, precos);
  }

  const procedimentos: ProcedimentoOption[] = (procedimentoRows ?? []).map((row) => ({
    id: row.id,
    nome: row.nome,
    precoVenda: Number(row.preco_venda),
    precosConvenio: precosPorProcedimento.get(row.id) ?? {},
  }));

  // Resolvido via lookup manual, não via embed `pacientes(nome)`/`procedimentos(nome)`
  // do PostgREST — o embed falha silenciosamente quando a policy RLS da tabela
  // relacionada bloqueia o join. Como já buscamos as duas listas de qualquer
  // forma pros selects, reaproveitamos.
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
      <h1 className="text-2xl font-extrabold tracking-tight text-ink">{getMessages().agenda.titulo}</h1>

      <AgendaBoard
        agendamentos={agendamentos}
        pacientes={pacientes}
        procedimentos={procedimentos}
      />
    </div>
  );
}
