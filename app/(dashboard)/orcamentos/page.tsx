import { FileText } from "lucide-react";
import { EmptyState } from "@/components/dashboard/empty-state";
import { OrcamentosLista } from "@/components/orcamentos/orcamentos-lista";
import { NovoOrcamentoButton } from "@/components/orcamentos/novo-orcamento-button";
import { createClient } from "@/lib/supabase/server";
import type { OrcamentoComTotal, OrcamentoStatus } from "@/types/orcamento";

interface PacienteOpcao {
  id: string;
  nome: string;
}

export default async function OrcamentosPage() {
  const supabase = createClient();

  const [orcamentosRes, pacientesRes] = await Promise.all([
    supabase
      .from("orcamentos_com_total")
      .select(
        "id, paciente_id, descricao, status, data, decidido_em, observacoes, created_at, valor_total, qtd_itens"
      )
      .order("data", { ascending: false }),
    supabase.from("pacientes").select("id, nome").order("nome"),
  ]);

  if (orcamentosRes.error) {
    console.error("OrcamentosPage: falha ao buscar orcamentos", orcamentosRes.error);
  }

  if (pacientesRes.error) {
    console.error("OrcamentosPage: falha ao buscar pacientes", pacientesRes.error);
  }

  const pacientes: PacienteOpcao[] = (pacientesRes.data ?? []).map((row) => ({
    id: row.id,
    nome: row.nome,
  }));

  const nomePorPaciente = new Map(pacientes.map((p) => [p.id, p.nome]));

  const orcamentos: (OrcamentoComTotal & { pacienteNome: string })[] = (
    orcamentosRes.data ?? []
  ).map((row) => ({
    id: row.id,
    pacienteId: row.paciente_id,
    pacienteNome: nomePorPaciente.get(row.paciente_id) ?? "Paciente removido",
    descricao: row.descricao,
    status: row.status as OrcamentoStatus,
    data: row.data,
    decididoEm: row.decidido_em,
    observacoes: row.observacoes,
    createdAt: row.created_at,
    valorTotal: Number(row.valor_total ?? 0),
    qtdItens: Number(row.qtd_itens ?? 0),
  }));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-navy">Orçamentos</h1>
        <NovoOrcamentoButton pacientes={pacientes} />
      </div>

      {pacientes.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="Cadastre um paciente primeiro"
          description="Todo orçamento pertence a um paciente. Cadastre quem vai receber a proposta e volte aqui."
          actionLabel="Ir para pacientes"
          actionHref="/pacientes"
        />
      ) : orcamentos.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="Nenhum orçamento registrado"
          description="Acompanhe aqui o que foi apresentado a cada paciente e quanto está parado esperando resposta."
          action={<NovoOrcamentoButton pacientes={pacientes} />}
        />
      ) : (
        <OrcamentosLista orcamentos={orcamentos} />
      )}
    </div>
  );
}

