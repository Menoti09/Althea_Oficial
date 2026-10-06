import { PieChart, Wallet } from "lucide-react";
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
import { getMessages } from "@/lib/i18n/server";
import { moduloDaPagina } from "@/lib/navegacao";
import { exigirModulo } from "@/lib/auth/permissoes";

interface FinanceiroPageProps {
  searchParams: { mes?: string | string[]; modulo?: string | string[] };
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
  const messages = getMessages();
  const t = messages.financeiro;
  const nav = messages.shell.nav;
  const supabase = createClient();
  const modulo = moduloDaPagina("/financeiro", searchParams.modulo);
  const emRecebimentos = modulo === "recebimentos";
  await exigirModulo(emRecebimentos ? "recebimentos" : "lancamentos");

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
        <h1 className="text-2xl font-extrabold tracking-tight text-ink">{t.titulo}</h1>
        <div className="rounded-xl border border-red/30 bg-red/5 p-6">
          <p className="text-sm text-red">
            {t.erroCarregar}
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

  const tiles = (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <SummaryTile
        label={mesesAtras === 0 ? t.receitasMes : t.receitasPeriodo}
        value={formatCurrency(totalReceitas)}
        tone="positive"
      />
      <SummaryTile
        label={mesesAtras === 0 ? t.despesasMes : t.despesasPeriodo}
        value={formatCurrency(totalDespesas)}
        tone="negative"
      />
      <SummaryTile
        label={mesesAtras === 0 ? t.saldoMes : t.saldoPeriodo}
        value={formatCurrency(saldo)}
        tone={saldo >= 0 ? "positive" : "negative"}
      />
    </div>
  );

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-extrabold tracking-tight text-ink">
          {emRecebimentos ? nav.modulos.recebimentos : nav.modulos.lancamentos}
        </h1>
        <div className="flex items-center gap-3">
          <MesFilter mesesAtras={mesesAtras} mesReferencia={mesInicio} />
          <NewLancamentoButton />
        </div>
      </div>

      {tiles}

      {emRecebimentos ? (
        mixRecebimento.qtdComForma > 0 ? (
          <MixRecebimentoCard mix={mixRecebimento} destaque />
        ) : (
          <EmptyState icon={PieChart} title={t.mixVazio} description={t.mixVazioTexto} />
        )
      ) : lancamentos.length === 0 ? (
        <EmptyState
          icon={Wallet}
          title={mesesAtras === 0 ? t.vazioMes : t.vazioPeriodo}
          description={t.vazioTexto}
          action={<NewLancamentoButton />}
        />
      ) : (
        <div className="glass-card overflow-hidden rounded-2xl shadow-panel">
          <LancamentosTable lancamentos={lancamentos} />
        </div>
      )}
    </div>
  );
}
