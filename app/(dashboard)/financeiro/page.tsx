import { Wallet } from "lucide-react";
import { NewLancamentoButton } from "@/components/financeiro/new-lancamento-button";
import { SummaryTile } from "@/components/financeiro/summary-tile";
import { LancamentosTable } from "@/components/financeiro/lancamentos-table";
import { MixRecebimentoCard } from "@/components/financeiro/mix-recebimento-card";
import { MesFilter } from "@/components/financeiro/mes-filter";
import { EmptyState } from "@/components/dashboard/empty-state";
import { createClient } from "@/lib/supabase/server";
import { monthBoundary, toISODate } from "@/lib/calculos";
import { getLancamentosDoPeriodo } from "@/lib/lancamentos/queries";
import { sumByTipo, agruparPorFormaPagamento } from "@/lib/lancamentos/agregacoes";
import { formatCurrency } from "@/lib/format";
import type { Lancamento } from "@/types/dashboard";

interface FinanceiroPageProps {
  searchParams: { mes?: string | string[] };
}

/** Meses atrás do mês corrente, a partir do query param `?mes=`. Sempre um
 *  inteiro >= 0 — valores inválidos ou negativos (navegar pro futuro) caem
 *  de volta no mês atual. */
function resolveMesesAtras(value: string | string[] | undefined): number {
  const raw = Array.isArray(value) ? value[0] : value;
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 0;
}

export default async function FinanceiroPage({ searchParams }: FinanceiroPageProps) {
  const supabase = createClient();

  const mesesAtras = resolveMesesAtras(searchParams.mes);
  const mesInicio = monthBoundary(mesesAtras);
  const mesFim = monthBoundary(mesesAtras - 1);

  const [{ data: rows, error: lancamentosError }, lancamentosMesAtual] = await Promise.all([
    supabase
      .from("lancamentos")
      .select(
        "id, tipo, categoria, descricao, valor, data_lancamento, forma_pagamento, parcelas"
      )
      .gte("data_lancamento", toISODate(mesInicio))
      .lt("data_lancamento", toISODate(mesFim))
      .order("data_lancamento", { ascending: false }),
    getLancamentosDoPeriodo(mesInicio, mesFim),
  ]);

  // Falha real (RLS, conexão, etc.) não pode virar silenciosamente "nenhum
  // lançamento" — mesmo padrão de configuracoes/page.tsx: loga e mostra
  // erro visível em vez de renderizar o EmptyState como se a clínica
  // estivesse mesmo vazia.
  if (lancamentosError) {
    console.error("FinanceiroPage: falha ao buscar lancamentos", lancamentosError);

    return (
      <div className="flex flex-col gap-6">
        <h1 className="text-xl font-extrabold tracking-tight text-navy">Financeiro</h1>
        <div className="rounded-xl border border-red/30 bg-red/5 p-6">
          <p className="text-sm text-red">
            Não foi possível carregar os lançamentos agora. Tente novamente em
            alguns instantes.
          </p>
        </div>
      </div>
    );
  }

  const lancamentos: Lancamento[] = (rows ?? []).map((row) => ({
    id: row.id,
    tipo: row.tipo,
    categoria: row.categoria,
    descricao: row.descricao,
    valor: Number(row.valor),
    data: row.data_lancamento,
    formaPagamento: row.forma_pagamento,
    parcelas: row.parcelas === null ? null : Number(row.parcelas),
  }));

  const totalReceitas = sumByTipo(lancamentosMesAtual, "receita");
  const totalDespesas = sumByTipo(lancamentosMesAtual, "despesa");
  const saldo = totalReceitas - totalDespesas;
  const mixRecebimento = agruparPorFormaPagamento(lancamentosMesAtual);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-xl font-extrabold tracking-tight text-navy">Financeiro</h1>
        <div className="flex items-center gap-3">
          <MesFilter mesesAtras={mesesAtras} mesReferencia={mesInicio} />
          <NewLancamentoButton />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <SummaryTile
          label={mesesAtras === 0 ? "Receitas do mês" : "Receitas no período"}
          value={formatCurrency(totalReceitas)}
          tone="positive"
        />
        <SummaryTile
          label={mesesAtras === 0 ? "Despesas do mês" : "Despesas no período"}
          value={formatCurrency(totalDespesas)}
          tone="negative"
        />
        <SummaryTile
          label={mesesAtras === 0 ? "Saldo do mês" : "Saldo no período"}
          value={formatCurrency(saldo)}
          tone={saldo >= 0 ? "positive" : "negative"}
        />
      </div>

      {mixRecebimento.qtdComForma > 0 && (
        <MixRecebimentoCard mix={mixRecebimento} />
      )}

      {lancamentos.length === 0 ? (
        <EmptyState
          icon={Wallet}
          title={
            mesesAtras === 0
              ? "Nenhum lançamento registrado neste mês"
              : "Nenhum lançamento neste mês"
          }
          description="Registre receitas e despesas aqui. Os lançamentos alimentam os relatórios e a análise de vazamentos."
          action={<NewLancamentoButton />}
        />
      ) : (
        <div className="rounded-2xl border border-neutral-200 bg-white shadow-panel">
          <LancamentosTable lancamentos={lancamentos} />
        </div>
      )}
    </div>
  );
}
