import { Wallet } from "lucide-react";
import { EmptyState } from "@/components/dashboard/empty-state";
import { RegistrarPagamentoButton } from "@/components/debitos/registrar-pagamento-button";
import { createClient } from "@/lib/supabase/server";
import type { FormaPagamento } from "@/types/debito";

const brl = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const dataCurta = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("pt-BR");

export default async function DebitosPage() {
  const supabase = createClient();

  const [debitosRes, pacientesRes, formasRes] = await Promise.all([
    supabase
      .from("debitos_com_saldo")
      .select(
        "id, paciente_id, orcamento_id, descricao, valor, vencimento, created_at, valor_pago, saldo, taxa_total, qtd_pagamentos"
      )
      .order("created_at", { ascending: false }),
    supabase.from("pacientes").select("id, nome"),
    supabase
      .from("formas_pagamento")
      .select("id, nome, taxa_percentual, prazo_dias, ativo")
      .eq("ativo", true)
      .order("nome"),
  ]);

  if (debitosRes.error) {
    console.error("DebitosPage: falha ao buscar debitos", debitosRes.error);
  }

  const nomePorPaciente = new Map(
    (pacientesRes.data ?? []).map((p) => [p.id, p.nome])
  );

  const formas: FormaPagamento[] = (formasRes.data ?? []).map((f) => ({
    id: f.id,
    nome: f.nome,
    taxaPercentual: Number(f.taxa_percentual),
    prazoDias: Number(f.prazo_dias),
    ativo: f.ativo,
  }));

  const debitos = (debitosRes.data ?? []).map((d) => ({
    id: d.id,
    pacienteNome: nomePorPaciente.get(d.paciente_id) ?? "Paciente removido",
    descricao: d.descricao,
    valor: Number(d.valor),
    vencimento: d.vencimento as string | null,
    valorPago: Number(d.valor_pago ?? 0),
    saldo: Number(d.saldo ?? 0),
    taxaTotal: Number(d.taxa_total ?? 0),
    qtdPagamentos: Number(d.qtd_pagamentos ?? 0),
  }));

  const totalAReceber = debitos.reduce((s, d) => s + d.saldo, 0);
  const totalRecebido = debitos.reduce((s, d) => s + d.valorPago, 0);
  const totalTaxas = debitos.reduce((s, d) => s + d.taxaTotal, 0);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold text-navy">Débitos</h1>

      {debitos.length === 0 ? (
        <EmptyState
          icon={Wallet}
          title="Nenhum débito registrado"
          description="Aqui fica o que os pacientes ainda devem. Um orçamento aprovado gera os débitos automaticamente."
          actionLabel="Ver orçamentos"
          actionHref="/orcamentos"
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-neutral-200 bg-white px-5 py-4">
              <p className="text-sm text-neutral-500">A receber</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums text-navy">
                {brl(totalAReceber)}
              </p>
            </div>
            <div className="rounded-xl border border-neutral-200 bg-white px-5 py-4">
              <p className="text-sm text-neutral-500">Recebido</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums text-green">
                {brl(totalRecebido)}
              </p>
            </div>
            <div className="rounded-xl border border-neutral-200 bg-white px-5 py-4">
              <p className="text-sm text-neutral-500">Perdido em taxas</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums text-amber">
                {brl(totalTaxas)}
              </p>
            </div>
          </div>

          <ul className="flex flex-col gap-3">
            {debitos.map((d) => {
              const quitado = d.saldo <= 0;

              return (
                <li
                  key={d.id}
                  className="rounded-xl border border-neutral-200 bg-white px-5 py-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-medium text-navy">{d.pacienteNome}</p>
                      <p className="mt-0.5 text-sm text-neutral-500">
                        {d.descricao}
                        {d.vencimento
                          ? ` · vence ${dataCurta(d.vencimento)}`
                          : ""}
                        {d.qtdPagamentos > 0
                          ? ` · ${d.qtdPagamentos} pagamento${d.qtdPagamentos > 1 ? "s" : ""}`
                          : ""}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="text-base font-semibold tabular-nums text-navy">
                        {brl(d.valor)}
                      </p>
                      {quitado ? (
                        <span className="mt-1 inline-block rounded-lg bg-green/10 px-2.5 py-1 text-xs font-medium text-green">
                          Quitado
                        </span>
                      ) : (
                        <p className="mt-0.5 text-sm tabular-nums text-neutral-500">
                          restam {brl(d.saldo)}
                        </p>
                      )}
                    </div>
                  </div>

                  {quitado ? null : (
                    <div className="mt-3 border-t border-neutral-100 pt-3">
                      <RegistrarPagamentoButton
                        debitoId={d.id}
                        saldo={d.saldo}
                        formas={formas}
                      />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}