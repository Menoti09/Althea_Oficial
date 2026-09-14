import { Wallet } from "lucide-react";
import { NewLancamentoButton } from "@/components/financeiro/new-lancamento-button";
import { SummaryTile } from "@/components/financeiro/summary-tile";
import { LancamentosTable } from "@/components/financeiro/lancamentos-table";
import { EmptyState } from "@/components/dashboard/empty-state";
import { createClient } from "@/lib/supabase/server";
import { monthBoundary, toISODate } from "@/lib/calculos";
import { formatCurrency } from "@/lib/format";
import type { Lancamento } from "@/types/dashboard";

export default async function FinanceiroPage() {
  const supabase = createClient();

  const currentMonthStart = monthBoundary(0);
  const nextMonthStart = monthBoundary(-1);

  const [{ data: rows }, { data: mesAtualRows }] = await Promise.all([
    supabase
      .from("lancamentos")
      .select("id, tipo, categoria, descricao, valor, data_lancamento")
      .order("data_lancamento", { ascending: false }),
    supabase
      .from("lancamentos")
      .select("tipo, valor")
      .gte("data_lancamento", toISODate(currentMonthStart))
      .lt("data_lancamento", toISODate(nextMonthStart)),
  ]);

  const lancamentos: Lancamento[] = (rows ?? []).map((row) => ({
    id: row.id,
    tipo: row.tipo,
    categoria: row.categoria,
    descricao: row.descricao,
    valor: Number(row.valor),
    data: row.data_lancamento,
  }));

  const lancamentosMesAtual = mesAtualRows ?? [];

  const totalReceitas = lancamentosMesAtual
    .filter((lancamento) => lancamento.tipo === "receita")
    .reduce((sum, lancamento) => sum + Number(lancamento.valor), 0);

  const totalDespesas = lancamentosMesAtual
    .filter((lancamento) => lancamento.tipo === "despesa")
    .reduce((sum, lancamento) => sum + Number(lancamento.valor), 0);

  const saldo = totalReceitas - totalDespesas;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-navy">Financeiro</h1>
        <NewLancamentoButton />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <SummaryTile
          label="Receitas do mês"
          value={formatCurrency(totalReceitas)}
          tone="positive"
        />
        <SummaryTile
          label="Despesas do mês"
          value={formatCurrency(totalDespesas)}
          tone="negative"
        />
        <SummaryTile
          label="Saldo do mês"
          value={formatCurrency(saldo)}
          tone={saldo >= 0 ? "positive" : "negative"}
        />
      </div>

      {lancamentos.length === 0 ? (
        <EmptyState
          icon={Wallet}
          title="Nenhum lançamento registrado"
          description="Registre receitas e despesas aqui. Os lançamentos alimentam os relatórios e a análise de vazamentos."
          action={<NewLancamentoButton />}
        />
      ) : (
        <div className="rounded-xl border border-neutral-200 bg-white shadow-sm">
          <LancamentosTable lancamentos={lancamentos} />
        </div>
      )}
    </div>
  );
}
