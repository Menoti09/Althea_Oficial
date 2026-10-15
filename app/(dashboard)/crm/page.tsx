import { CalendarCheck, Handshake, Stethoscope } from "lucide-react";
import { NewLeadButton } from "@/components/crm/new-lead-button";
import { CrmKanban } from "@/components/crm/crm-kanban";
import { EmptyState } from "@/components/dashboard/empty-state";
import { UpsellScreen } from "@/components/planos/upsell-screen";
import { ClientesRfm, type PacienteContato } from "@/components/relacionamento/clientes-rfm";
import { MargensRanking } from "@/components/relacionamento/margens-ranking";
import { CanaisLeads } from "@/components/relacionamento/canais-leads";
import { createClient } from "@/lib/supabase/server";
import { buscarTodas } from "@/lib/supabase/paginar";
import { getAssinaturaStatus, getClinicaId } from "@/lib/auth/get-clinica";
import { exigirModulo } from "@/lib/auth/permissoes";
import { daysAgo } from "@/lib/ai/get-ai-context-data";
import { taxaEfetivaMedia } from "@/lib/calculos";
import { calcularRfm, MESES_JANELA_RFM } from "@/lib/relacionamento/rfm";
import { analisarMargens, DIAS_PERIODO_MARGENS } from "@/lib/relacionamento/margens";
import { resumoPorCanal } from "@/lib/relacionamento/canais";
import { moduloDaPagina } from "@/lib/navegacao";
import { podeAcessar, type Perfil } from "@/lib/permissoes";
import type { Lead } from "@/types/lead";
import { getMessages } from "@/lib/i18n/server";

interface CrmPageProps {
  searchParams: { modulo?: string | string[] };
}

/** Marketing de relacionamento (rota /crm): Clientes (RFM), Margem por
 *  procedimento e Leads. Tudo exclusivo do plano Profissional pago: o teste
 *  grátis não libera esse módulo (`marketingLiberado`). */
export default async function CrmPage({ searchParams }: CrmPageProps) {
  const messages = getMessages();
  const t = messages.crm;
  const nav = messages.shell.nav;
  const param = moduloDaPagina("/crm", searchParams.modulo);
  const modulo = param === "margens" ? "margens" : param === "leads" ? "leads" : "clientes";
  const perfil = await exigirModulo(modulo);

  const assinatura = await getAssinaturaStatus();
  if (!assinatura.marketingLiberado) {
    const emTeste = assinatura.emTrial && assinatura.statusAssinatura !== "ativa";
    return (
      <div className="flex flex-col gap-6">
        <h1 className="text-2xl font-extrabold tracking-tight text-ink">{t.titulo}</h1>
        <UpsellScreen
          icon={Handshake}
          titulo={t.upsellTitulo}
          descricao={t.upsellTexto}
          nota={emTeste ? messages.shell.upsell.foraDoTeste : undefined}
        />
      </div>
    );
  }

  if (modulo === "margens") {
    return (
      <Pagina titulo={nav.modulos.margens} subtitulo={t.margens.sub}>
        <Margens />
      </Pagina>
    );
  }

  if (modulo === "leads") {
    return <Leads />;
  }

  return (
    <Pagina titulo={nav.modulos.clientes} subtitulo={t.clientes.sub}>
      <Clientes perfil={perfil} />
    </Pagina>
  );
}

function Pagina({ titulo, subtitulo, children }: { titulo: string; subtitulo: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-ink">{titulo}</h1>
        <p className="mt-1 text-[13px] text-neutral-400">{subtitulo}</p>
      </div>
      {children}
    </div>
  );
}

interface AtendimentoRow {
  paciente_id: string;
  data_hora: string;
  valor_cobrado: number | string | null;
}

async function Clientes({ perfil }: { perfil: Perfil }) {
  const t = getMessages().crm.clientes;
  const supabase = createClient();
  const desde = daysAgo(MESES_JANELA_RFM * 365 / 12).toISOString();

  const atendimentos = await buscarTodas<AtendimentoRow>((de, ate) =>
    supabase
      .from("agendamentos")
      .select("paciente_id, data_hora, valor_cobrado")
      .eq("status", "realizado")
      .gte("data_hora", desde)
      .order("id", { ascending: true })
      .range(de, ate)
  );
  if (atendimentos.error) {
    console.error("Clientes RFM: falha ao buscar atendimentos", atendimentos.error);
  }

  const resultado = calcularRfm(
    atendimentos.data.map((row) => ({
      pacienteId: row.paciente_id,
      dataHora: row.data_hora,
      valor: row.valor_cobrado === null ? null : Number(row.valor_cobrado),
    }))
  );

  if (resultado.pacientes.length === 0) {
    return (
      <EmptyState
        icon={CalendarCheck}
        title={t.vazioTitulo}
        description={t.vazioTexto}
        actionLabel={podeAcessar(perfil, "agenda") ? t.irAgenda : undefined}
        actionHref="/agenda"
      />
    );
  }

  // Nome/telefone só de quem aparece nas listas, não da base inteira.
  const ids = Array.from(new Set([...resultado.melhores, ...resultado.menores].map((p) => p.pacienteId)));
  const { data: pacienteRows, error: pacientesError } = await supabase
    .from("pacientes")
    .select("id, nome, telefone")
    .in("id", ids);
  if (pacientesError) {
    console.error("Clientes RFM: falha ao buscar pacientes", pacientesError);
  }

  const pacientes: Record<string, PacienteContato> = Object.fromEntries(
    (pacienteRows ?? []).map((p) => [p.id as string, { nome: p.nome as string, telefone: (p.telefone as string | null) ?? null }])
  );

  return <ClientesRfm resultado={resultado} pacientes={pacientes} podeAbrirPaciente={podeAcessar(perfil, "pacientes")} />;
}

async function Margens() {
  const t = getMessages().crm.margens;
  const supabase = createClient();
  const clinicaId = await getClinicaId();
  const desde = daysAgo(DIAS_PERIODO_MARGENS).toISOString();

  const [{ data: procedimentoRows, error: procedimentosError }, { data: clinica }, { data: taxas }, atendimentos] =
    await Promise.all([
      supabase
        .from("procedimentos")
        .select("id, nome, preco_venda, custo_material, custo_laboratorio, custo_hora_profissional, duracao_minutos")
        .order("nome", { ascending: true }),
      supabase.from("clinicas").select("custo_fixo_mensal, horas_uteis_mes").eq("id", clinicaId).single(),
      // Taxas (migration 012) são opcionais: sem elas, o lucro sai sem desconto da maquininha.
      supabase
        .from("clinicas")
        .select(
          "taxa_debito, taxa_credito_vista, taxa_credito_parcelado, usa_antecipacao, taxa_antecipacao, mix_dinheiro_pix, mix_debito, mix_credito_vista, mix_credito_parcelado"
        )
        .eq("id", clinicaId)
        .single(),
      buscarTodas<{ procedimento_id: string | null; valor_cobrado: number | string | null }>((de, ate) =>
        supabase
          .from("agendamentos")
          .select("procedimento_id, valor_cobrado")
          .eq("status", "realizado")
          .gte("data_hora", desde)
          .order("id", { ascending: true })
          .range(de, ate)
      ),
    ]);

  if (procedimentosError) {
    console.error("Margens: falha ao buscar procedimentos", procedimentosError);
  }
  if (atendimentos.error) {
    console.error("Margens: falha ao buscar atendimentos", atendimentos.error);
  }

  const taxaPercentual = taxas
    ? taxaEfetivaMedia({
        taxa_debito: Number(taxas.taxa_debito ?? 0),
        taxa_credito_vista: Number(taxas.taxa_credito_vista ?? 0),
        taxa_credito_parcelado: Number(taxas.taxa_credito_parcelado ?? 0),
        usa_antecipacao: Boolean(taxas.usa_antecipacao ?? false),
        taxa_antecipacao: Number(taxas.taxa_antecipacao ?? 0),
        mix_dinheiro_pix: Number(taxas.mix_dinheiro_pix ?? 0),
        mix_debito: Number(taxas.mix_debito ?? 0),
        mix_credito_vista: Number(taxas.mix_credito_vista ?? 0),
        mix_credito_parcelado: Number(taxas.mix_credito_parcelado ?? 0),
      })
    : 0;

  const numeroOuNull = (valor: unknown): number | null => (valor === null || valor === undefined ? null : Number(valor));

  const resultado = analisarMargens(
    (procedimentoRows ?? []).map((row) => ({
      id: row.id as string,
      nome: row.nome as string,
      precoVenda: Number(row.preco_venda),
      custoMaterial: numeroOuNull(row.custo_material),
      custoLaboratorio: numeroOuNull(row.custo_laboratorio),
      custoHoraProfissional: numeroOuNull(row.custo_hora_profissional),
      duracaoMinutos: numeroOuNull(row.duracao_minutos),
    })),
    {
      custoFixoMensal: numeroOuNull(clinica?.custo_fixo_mensal),
      horasUteisMes: numeroOuNull(clinica?.horas_uteis_mes),
    },
    taxaPercentual,
    atendimentos.data.map((row) => ({
      procedimentoId: row.procedimento_id,
      valor: row.valor_cobrado === null ? null : Number(row.valor_cobrado),
    }))
  );

  if (resultado.procedimentos.length === 0) {
    return (
      <EmptyState
        icon={Stethoscope}
        title={t.vazioTitulo}
        description={t.vazioTexto}
        actionLabel={t.irProcedimentos}
        actionHref="/procedimentos"
      />
    );
  }

  return <MargensRanking resultado={resultado} />;
}

async function Leads() {
  const messages = getMessages();
  const t = messages.crm;
  const supabase = createClient();

  const [{ data: rows, error }, { data: pacienteRows }] = await Promise.all([
    supabase
      .from("leads")
      .select("id, nome, telefone, email, origem, status, observacoes, created_at, valor_estimado, paciente_id")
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
        <h1 className="text-2xl font-extrabold tracking-tight text-ink">{messages.shell.nav.modulos.leads}</h1>
        <NewLeadButton />
      </div>

      {leads.length === 0 ? (
        <EmptyState
          icon={Handshake}
          title={t.vazioTitulo}
          description={t.vazioTexto}
          action={<NewLeadButton />}
        />
      ) : (
        <>
          <CanaisLeads canais={resumoPorCanal(leads)} />
          <CrmKanban leads={leads} pacientes={pacientes} />
        </>
      )}
    </div>
  );
}
