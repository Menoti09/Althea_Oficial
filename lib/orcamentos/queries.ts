import { createClient } from "@/lib/supabase/client";
import type {
  OrcamentoComTotal,
  OrcamentoItem,
  OrcamentoStatus,
} from "@/types/orcamento";

async function getClinicaIdBrowser(): Promise<string> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("NAO_AUTENTICADO");

  const { data, error } = await supabase
    .from("usuarios")
    .select("clinica_id")
    .eq("id", user.id)
    .single();

  if (error || !data) throw new Error("SEM_CLINICA");
  return data.clinica_id;
}

export async function listarOrcamentos(
  pacienteId?: string,
): Promise<OrcamentoComTotal[]> {
  const supabase = createClient();
  let q = supabase
    .from("orcamentos_com_total")
    .select("*")
    .order("data", { ascending: false });

  if (pacienteId) q = q.eq("paciente_id", pacienteId);

  const { data, error } = await q;
  if (error) throw error;

  return (data ?? []).map((r: Record<string, unknown>) => ({
    id: r.id as string,
    pacienteId: r.paciente_id as string,
    descricao: (r.descricao as string) ?? null,
    status: r.status as OrcamentoStatus,
    data: r.data as string,
    decididoEm: (r.decidido_em as string) ?? null,
    observacoes: (r.observacoes as string) ?? null,
    createdAt: r.created_at as string,
    valorTotal: Number(r.valor_total ?? 0),
    qtdItens: Number(r.qtd_itens ?? 0),
  }));
}

export async function listarItens(orcamentoId: string): Promise<OrcamentoItem[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("orcamento_itens")
    .select("*")
    .eq("orcamento_id", orcamentoId)
    .order("created_at", { ascending: true });

  if (error) throw error;

  return (data ?? []).map((r: Record<string, unknown>) => ({
    id: r.id as string,
    orcamentoId: r.orcamento_id as string,
    procedimentoId: (r.procedimento_id as string) ?? null,
    descricao: r.descricao as string,
    quantidade: Number(r.quantidade),
    valorUnitario: Number(r.valor_unitario),
    createdAt: r.created_at as string,
  }));
}

export async function criarOrcamento(input: {
  pacienteId: string;
  descricao?: string;
  observacoes?: string;
}): Promise<string> {
  const supabase = createClient();
  const clinicaId = await getClinicaIdBrowser();

  const { data, error } = await supabase
    .from("orcamentos")
    .insert({
      clinica_id: clinicaId,
      paciente_id: input.pacienteId,
      descricao: input.descricao ?? null,
      observacoes: input.observacoes ?? null,
    })
    .select("id")
    .single();

  if (error) throw error;
  return data.id;
}

export async function adicionarItem(input: {
  orcamentoId: string;
  procedimentoId: string | null;
  descricao: string;
  quantidade: number;
  valorUnitario: number;
}): Promise<void> {
  const supabase = createClient();
  const clinicaId = await getClinicaIdBrowser();

  const { error } = await supabase.from("orcamento_itens").insert({
    clinica_id: clinicaId,
    orcamento_id: input.orcamentoId,
    procedimento_id: input.procedimentoId,
    descricao: input.descricao,
    quantidade: input.quantidade,
    valor_unitario: input.valorUnitario,
  });

  if (error) throw error;
}

export async function removerItem(itemId: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from("orcamento_itens")
    .delete()
    .eq("id", itemId);

  if (error) throw error;
}

export async function mudarStatus(
  orcamentoId: string,
  status: OrcamentoStatus,
): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from("orcamentos")
    .update({
      status,
      decidido_em: status === "aberto" ? null : new Date().toISOString(),
    })
    .eq("id", orcamentoId);

  if (error) throw error;
}