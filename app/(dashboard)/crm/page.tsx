import { Handshake } from "lucide-react";
import { NewLeadButton } from "@/components/crm/new-lead-button";
import { CrmKanban } from "@/components/crm/crm-kanban";
import { EmptyState } from "@/components/dashboard/empty-state";
import { UpsellScreen } from "@/components/planos/upsell-screen";
import { createClient } from "@/lib/supabase/server";
import { getAssinaturaStatus } from "@/lib/auth/get-clinica";
import type { Lead } from "@/types/lead";

export default async function CrmPage() {
  const assinatura = await getAssinaturaStatus();
  if (assinatura.planoEfetivo === "essencial") {
    return (
      <div className="flex flex-col gap-6">
        <h1 className="text-xl font-extrabold tracking-tight text-navy">CRM</h1>
        <UpsellScreen
          icon={Handshake}
          titulo="Organize seus leads com automação"
          descricao="Acompanhe pacientes em potencial num funil que avança sozinho conforme agendamento, orçamento aprovado e primeira receita acontecem — sem precisar arrastar nada manualmente."
        />
      </div>
    );
  }

  const supabase = createClient();

  const [{ data: rows, error }, { data: pacienteRows }] = await Promise.all([
    supabase
      .from("leads")
      .select(
        "id, nome, telefone, email, origem, status, observacoes, created_at, valor_estimado, paciente_id"
      )
      .order("created_at", { ascending: false }),
    supabase.from("pacientes").select("id, nome").order("nome", { ascending: true }),
  ]);

  if (error) {
    console.error("CrmPage: falha ao buscar leads", error);
  }

  const pacientes = (pacienteRows ?? []).map((p) => ({ id: p.id, nome: p.nome }));

  const leads: Lead[] = (rows ?? []).map((row) => ({
    id: row.id,
    nome: row.nome,
    telefone: row.telefone,
    email: row.email,
    origem: row.origem,
    status: row.status,
    observacoes: row.observacoes,
    createdAt: row.created_at,
    valorEstimado: row.valor_estimado === null ? null : Number(row.valor_estimado),
    pacienteId: row.paciente_id,
  }));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-extrabold tracking-tight text-navy">CRM</h1>
        <NewLeadButton />
      </div>

      {leads.length === 0 ? (
        <EmptyState
          icon={Handshake}
          title="Nenhum lead no funil"
          description="Acompanhe aqui os pacientes em potencial, do primeiro contato até o fechamento."
          action={<NewLeadButton />}
        />
      ) : (
        <CrmKanban leads={leads} pacientes={pacientes} />
      )}
    </div>
  );
}
