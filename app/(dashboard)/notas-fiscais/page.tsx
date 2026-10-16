import { AlertTriangle, Receipt } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getClinicaId, getAssinaturaStatus } from "@/lib/auth/get-clinica";
import { exigirModulo } from "@/lib/auth/permissoes";
import { EmptyState } from "@/components/dashboard/empty-state";
import { NovaNotaButton } from "@/components/notas-fiscais/nova-nota-button";
import { CancelarNotaButton } from "@/components/notas-fiscais/cancelar-nota-button";
import { UpsellScreen } from "@/components/planos/upsell-screen";
import { formatCurrency, formatDateTimeBR } from "@/lib/format";
import { getMessages } from "@/lib/i18n/server";
import { rich } from "@/lib/i18n/rich";

export default async function NotasFiscaisPage() {
  await exigirModulo("notasFiscais");
  const t = getMessages().notas;
  const assinatura = await getAssinaturaStatus();
  if (assinatura.planoEfetivo === "essencial") {
    return (
      <div className="flex flex-col gap-6">
        <h1 className="text-2xl font-extrabold tracking-tight text-ink">{t.titulo}</h1>
        <UpsellScreen
          icon={Receipt}
          titulo={t.upsellTitulo}
          descricao={t.upsellTexto}
        />
      </div>
    );
  }

  const supabase = createClient();
  const clinicaId = await getClinicaId();

  const [{ data: notasRows, error: notasError }, { data: pacienteRows }] = await Promise.all([
    supabase
      .from("notas_fiscais")
      .select("id, paciente_id, descricao, valor, status, created_at")
      .eq("clinica_id", clinicaId)
      .order("created_at", { ascending: false }),
    supabase.from("pacientes").select("id, nome"),
  ]);

  if (notasError) {
    console.error("NotasFiscaisPage: falha ao buscar notas", notasError);
  }

  const pacienteNomeById = new Map((pacienteRows ?? []).map((p) => [p.id, p.nome]));
  const notas = notasRows ?? [];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight text-ink">{t.titulo}</h1>
        <NovaNotaButton />
      </div>

      <div className="flex items-start gap-3 rounded-2xl border border-amber/30 bg-amber/5 p-4">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber" strokeWidth={2} />
        <p className="text-sm text-ink">
          {rich(t.aviso)}
        </p>
      </div>

      {notas.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title={t.vazioTitulo}
          description={t.vazioTexto}
          action={<NovaNotaButton />}
        />
      ) : (
        <div className="glass-card rounded-2xl shadow-panel">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-neutral-100 text-xs font-medium uppercase tracking-wide text-neutral-400">
                  <th className="px-5 py-3">{t.colunas.data}</th>
                  <th className="px-5 py-3">{t.colunas.descricao}</th>
                  <th className="px-5 py-3">{t.colunas.paciente}</th>
                  <th className="px-5 py-3">{t.colunas.status}</th>
                  <th className="px-5 py-3 text-right">{t.colunas.valor}</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {notas.map((nota) => (
                  <tr key={nota.id}>
                    <td className="whitespace-nowrap px-5 py-3 text-neutral-500">
                      {formatDateTimeBR(nota.created_at)}
                    </td>
                    <td className="px-5 py-3 font-medium text-ink">{nota.descricao}</td>
                    <td className="px-5 py-3 text-neutral-500">
                      {nota.paciente_id
                        ? pacienteNomeById.get(nota.paciente_id) ?? t.pacienteRemovido
                        : "—"}
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                          nota.status === "cancelada"
                            ? "bg-red/10 text-red"
                            : "bg-green/10 text-green-ink"
                        }`}
                      >
                        {nota.status === "cancelada" ? t.cancelada : t.registrada}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-right font-semibold text-ink">
                      {formatCurrency(Number(nota.valor))}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-right">
                      {nota.status !== "cancelada" && <CancelarNotaButton id={nota.id} />}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
