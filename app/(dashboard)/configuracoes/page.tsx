import { ConfiguracoesForm, type TaxasState } from "@/components/configuracoes/configuracoes-form";
import { PlanoCard } from "@/components/configuracoes/plano-card";
import { PlanosGrid } from "@/components/configuracoes/planos-grid";
import {
  ConveniosCard,
  type ConvenioConfig,
  type ProcedimentoConvenioConfig,
} from "@/components/configuracoes/convenios-card";
import { EquipeCard, type ConvitePendente, type MembroEquipe } from "@/components/configuracoes/equipe-card";
import { createClient } from "@/lib/supabase/server";
import { getAuthUser, getClinicaId, getAssinaturaStatus } from "@/lib/auth/get-clinica";
import { exigirModulo } from "@/lib/auth/permissoes";
import { migrationEquipePendente } from "@/lib/equipe/erros-rpc";
import { papelDoRole, sanitizarModulos } from "@/lib/permissoes";
import { PG_UNDEFINED_COLUMN } from "@/lib/supabase/errors";
import { custoProcedimento } from "@/lib/calculos";
import { getMessages } from "@/lib/i18n/server";
import { moduloDaPagina } from "@/lib/navegacao";
import { Aviso } from "@/components/ui/aviso";

interface ConfiguracoesPageProps {
  searchParams: { modulo?: string | string[] };
}

export default async function ConfiguracoesPage({ searchParams }: ConfiguracoesPageProps) {
  const messages = getMessages();
  const t = messages.config;
  const nav = messages.shell.nav;
  const modulo = moduloDaPagina("/configuracoes", searchParams.modulo);
  // Configurações inteira é do gestor (funcionário é mandado pro que pode abrir).
  await exigirModulo(
    modulo === "plano" ? "plano" : modulo === "convenios" ? "convenios" : modulo === "equipe" ? "equipe" : "custos"
  );

  if (modulo === "equipe") {
    return (
      <div className="flex flex-col gap-5">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink">{nav.modulos.equipe}</h1>
          <p className="mt-1 text-sm text-neutral-500">{t.equipe.sub}</p>
        </div>
        <Equipe />
      </div>
    );
  }

  const supabase = createClient();
  const clinicaId = await getClinicaId();
  const assinaturaStatus = await getAssinaturaStatus();

  const [custoFixoResult, taxasResult, conveniosResult, precosResult, procedimentosResult] = await Promise.all([
    supabase
      .from("clinicas")
      .select("custo_fixo_mensal, horas_uteis_mes, custo_hora_padrao")
      .eq("id", clinicaId)
      .single(),
    supabase
      .from("clinicas")
      .select(
        "taxa_debito, taxa_credito_vista, taxa_credito_parcelado, usa_antecipacao, taxa_antecipacao, mix_dinheiro_pix, mix_debito, mix_credito_vista, mix_credito_parcelado"
      )
      .eq("id", clinicaId)
      .single(),
    supabase
      .from("convenios")
      .select("id, nome, prazo_recebimento_dias")
      .eq("clinica_id", clinicaId)
      .order("nome", { ascending: true }),
    supabase
      .from("convenio_precos")
      .select("convenio_id, procedimento_id, valor")
      .eq("clinica_id", clinicaId),
    supabase
      .from("procedimentos")
      .select("id, nome, preco_venda, custo_material, custo_laboratorio, custo_hora_profissional, duracao_minutos")
      .eq("clinica_id", clinicaId)
      .order("nome", { ascending: true }),
  ]);

  // Query A (custo fixo) é a base histórica da página — se ela falhar é um
  // erro de verdade (RLS, conexão, etc.), não um caso esperado. Sem
  // fallback silencioso: mostra erro visível em vez de renderizar o form
  // como se a clínica não tivesse nada configurado.
  if (custoFixoResult.error) {
    console.error(
      "ConfiguracoesPage: falha ao buscar custo fixo da clinica",
      custoFixoResult.error
    );

    return (
      <div className="flex flex-col gap-6">
        <h1 className="text-2xl font-extrabold tracking-tight text-ink">{t.titulo}</h1>
        <Aviso role="alert">{t.erroCarregar}</Aviso>
      </div>
    );
  }

  const clinica = custoFixoResult.data;

  // Query B (taxas de recebimento) é independente — se falhar, a clínica
  // continua podendo editar custo fixo normalmente. Distingue "migration
  // 012 ainda não rodou" (coluna não existe) de qualquer outro erro.
  let taxas: TaxasState;
  if (taxasResult.error) {
    if (taxasResult.error.code === PG_UNDEFINED_COLUMN) {
      taxas = { status: "migration_pendente" };
    } else {
      console.error(
        "ConfiguracoesPage: falha ao buscar taxas de recebimento",
        taxasResult.error
      );
      taxas = { status: "erro" };
    }
  } else {
    const t = taxasResult.data;
    taxas = {
      status: "ok",
      taxaDebito: Number(t.taxa_debito ?? 1.99),
      taxaCreditoVista: Number(t.taxa_credito_vista ?? 3.49),
      taxaCreditoParcelado: Number(t.taxa_credito_parcelado ?? 4.99),
      usaAntecipacao: Boolean(t.usa_antecipacao ?? false),
      taxaAntecipacao: Number(t.taxa_antecipacao ?? 2.0),
      mixDinheiroPix: Number(t.mix_dinheiro_pix ?? 30),
      mixDebito: Number(t.mix_debito ?? 25),
      mixCreditoVista: Number(t.mix_credito_vista ?? 25),
      mixCreditoParcelado: Number(t.mix_credito_parcelado ?? 20),
    };
  }

  if (conveniosResult.error) {
    console.error("ConfiguracoesPage: falha ao buscar convenios", conveniosResult.error);
  }
  if (precosResult.error) {
    console.error("ConfiguracoesPage: falha ao buscar precos de convenio", precosResult.error);
  }
  if (procedimentosResult.error) {
    console.error("ConfiguracoesPage: falha ao buscar procedimentos", procedimentosResult.error);
  }

  const precosPorConvenio = new Map<string, Record<string, number>>();
  for (const row of precosResult.data ?? []) {
    const precos = precosPorConvenio.get(row.convenio_id) ?? {};
    precos[row.procedimento_id] = Number(row.valor);
    precosPorConvenio.set(row.convenio_id, precos);
  }

  const convenios: ConvenioConfig[] = (conveniosResult.data ?? []).map((c) => ({
    id: c.id,
    nome: c.nome,
    prazoRecebimentoDias: Number(c.prazo_recebimento_dias),
    precos: precosPorConvenio.get(c.id) ?? {},
  }));

  const overhead = {
    custo_fixo_mensal: clinica?.custo_fixo_mensal ?? null,
    horas_uteis_mes: clinica?.horas_uteis_mes ?? null,
  };
  const procedimentosConvenio: ProcedimentoConvenioConfig[] = (procedimentosResult.data ?? []).map((p) => ({
    id: p.id,
    nome: p.nome,
    precoVenda: Number(p.preco_venda),
    custoTotal: custoProcedimento(p, overhead)?.total ?? null,
  }));

  const titulo =
    modulo === "plano" ? nav.modulos.plano : modulo === "convenios" ? nav.modulos.convenios : nav.modulos.custos;

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-ink">{titulo}</h1>
        {modulo === null && <p className="mt-1 text-sm text-neutral-500">{t.subtitulo}</p>}
      </div>

      {modulo === "plano" ? (
        <>
          <PlanoCard status={assinaturaStatus} />
          <PlanosGrid status={assinaturaStatus} />
        </>
      ) : modulo === "convenios" ? (
        <ConveniosCard
          convenios={convenios}
          procedimentos={procedimentosConvenio}
          indisponivel={Boolean(conveniosResult.error)}
        />
      ) : (
        <ConfiguracoesForm
          custoFixoMensal={
            clinica?.custo_fixo_mensal !== null && clinica?.custo_fixo_mensal !== undefined
              ? Number(clinica.custo_fixo_mensal)
              : null
          }
          horasUteisMes={
            clinica?.horas_uteis_mes !== null && clinica?.horas_uteis_mes !== undefined
              ? Number(clinica.horas_uteis_mes)
              : null
          }
          custoHoraPadrao={
            clinica?.custo_hora_padrao !== null && clinica?.custo_hora_padrao !== undefined
              ? Number(clinica.custo_hora_padrao)
              : null
          }
          taxas={taxas}
        />
      )}
    </div>
  );
}

interface LinhaMembro {
  id: string;
  nome: string | null;
  email: string | null;
  role: string | null;
  modulos: unknown;
}

/** Equipe e acessos: membros da clínica (o gestor vê todos — migration 022)
 *  e convites pendentes. */
async function Equipe() {
  const supabase = createClient();
  const user = await getAuthUser();

  const [membrosResult, convitesResult] = await Promise.all([
    supabase.from("usuarios").select("id, nome, email, role, modulos").order("nome", { ascending: true }),
    supabase
      .from("convites")
      .select("id, email, nome, modulos, created_at")
      .is("aceito_em", null)
      .order("created_at", { ascending: false }),
  ]);

  const indisponivel =
    migrationEquipePendente(membrosResult.error?.code) || migrationEquipePendente(convitesResult.error?.code);
  if (membrosResult.error && !indisponivel) {
    console.error("Equipe: falha ao buscar membros", membrosResult.error);
  }
  if (convitesResult.error && !indisponivel) {
    console.error("Equipe: falha ao buscar convites", convitesResult.error);
  }

  const membros: MembroEquipe[] = ((membrosResult.data ?? []) as LinhaMembro[])
    .map((linha) => {
      const papel = papelDoRole(linha.role);
      return {
        id: linha.id,
        nome: linha.nome ?? linha.email ?? "",
        email: linha.email ?? "",
        papel,
        modulos: papel === "gestor" || linha.modulos === null ? null : sanitizarModulos(linha.modulos),
        voce: linha.id === user?.id,
      };
    })
    // Gestor primeiro, depois a equipe em ordem alfabética.
    .sort((a, b) => Number(b.papel === "gestor") - Number(a.papel === "gestor"));

  const convites: ConvitePendente[] = (convitesResult.data ?? []).map((linha) => ({
    id: linha.id as string,
    email: linha.email as string,
    nome: (linha.nome as string | null) ?? null,
    modulos: sanitizarModulos(linha.modulos),
    createdAt: linha.created_at as string,
  }));

  return <EquipeCard membros={membros} convites={convites} indisponivel={indisponivel} />;
}
