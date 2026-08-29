import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { ItensOrcamento } from "@/components/orcamentos/itens-orcamento";
import { createClient } from "@/lib/supabase/server";
import {
  ORCAMENTO_STATUS_BADGE_CLASSES,
  ORCAMENTO_STATUS_LABELS,
} from "@/lib/orcamentos/config";
import { cn } from "@/lib/utils";
import type { OrcamentoItem, OrcamentoStatus } from "@/types/orcamento";

interface PageProps {
  params: { id: string };
}

export default async function OrcamentoDetalhePage({ params }: PageProps) {
  const supabase = createClient();

  const [orcamentoRes, itensRes, procedimentosRes] = await Promise.all([
    supabase
      .from("orcamentos")
      .select("id, paciente_id, descricao, status, data, observacoes, created_at")
      .eq("id", params.id)
      .maybeSingle(),
    supabase
      .from("orcamento_itens")
      .select("id, orcamento_id, procedimento_id, descricao, quantidade, valor_unitario, created_at")
      .eq("orcamento_id", params.id)
      .order("created_at"),
    supabase
      .from("procedimentos")
      .select("id, nome, preco_venda, duracao_minutos")
      .order("nome"),
  ]);

  if (orcamentoRes.error) {
    console.error("OrcamentoDetalhe: falha ao buscar orcamento", orcamentoRes.error);
  }

  if (!orcamentoRes.data) {
    notFound();
  }

  const orcamento = orcamentoRes.data;

  const { data: paciente } = await supabase
    .from("pacientes")
    .select("nome")
    .eq("id", orcamento.paciente_id)
    .maybeSingle();

  const itens: OrcamentoItem[] = (itensRes.data ?? []).map((row) => ({
    id: row.id,
    orcamentoId: row.orcamento_id,
    procedimentoId: row.procedimento_id,
    descricao: row.descricao,
    quantidade: Number(row.quantidade),
    valorUnitario: Number(row.valor_unitario),
    createdAt: row.created_at,
  }));

  const procedimentos = (procedimentosRes.data ?? []).map((row) => ({
    id: row.id,
    nome: row.nome,
    precoVenda: Number(row.preco_venda ?? 0),
  }));

  const status = orcamento.status as OrcamentoStatus;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link
          href="/orcamentos"
          className="inline-flex items-center gap-1.5 text-sm text-neutral-500 transition-colors hover:text-navy"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
          Voltar para orçamentos
        </Link>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold text-navy">
              {paciente?.nome ?? "Paciente removido"}
            </h1>
            <p className="mt-0.5 text-sm text-neutral-500">
              {orcamento.descricao ?? "Sem descrição"} ·{" "}
              {new Date(`${orcamento.data}T00:00:00`).toLocaleDateString("pt-BR")}
            </p>
          </div>
          <span
            className={cn(
              "rounded-lg px-2.5 py-1 text-xs font-medium",
              ORCAMENTO_STATUS_BADGE_CLASSES[status]
            )}
          >
            {ORCAMENTO_STATUS_LABELS[status]}
          </span>
        </div>
      </div>

      <ItensOrcamento
        orcamentoId={orcamento.id}
        itens={itens}
        procedimentos={procedimentos}
        somenteLeitura={status !== "aberto"}
      />
    </div>
  );
}