import { Handshake } from "lucide-react";
import { NewLeadButton } from "@/components/crm/new-lead-button";
import { CrmKanban } from "@/components/crm/crm-kanban";
import { EmptyState } from "@/components/dashboard/empty-state";
import { createClient } from "@/lib/supabase/server";
import type { Lead } from "@/types/lead";

export default async function CrmPage() {
  const supabase = createClient();

  const { data: rows, error } = await supabase
    .from("leads")
    .select("id, nome, telefone, email, origem, status, observacoes, created_at")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("CrmPage: falha ao buscar leads", error);
  }

  const leads: Lead[] = (rows ?? []).map((row) => ({
    id: row.id,
    nome: row.nome,
    telefone: row.telefone,
    email: row.email,
    origem: row.origem,
    status: row.status,
    observacoes: row.observacoes,
    createdAt: row.created_at,
  }));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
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
        <CrmKanban leads={leads} />
      )}
    </div>
  );
}
