import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getClinicaId, getAssinaturaStatus } from "@/lib/auth/get-clinica";
import { semPermissao } from "@/lib/auth/permissoes";
import { getMotorContext } from "@/lib/motor/contexto";
import { executarRegras } from "@/lib/motor/executar";
import { callGroqChat, type ChatMessage } from "@/lib/ai/groq";
import { getLocale } from "@/lib/i18n/server";

export const runtime = "edge";

const MAX_HISTORICO = 12;

const CONHECIMENTO_DO_SISTEMA = `
MÓDULOS DA ALTHEA (o que cada um faz e onde fica, pra você orientar o gestor):
- Dashboard (/dashboard): visão geral: lucro do mês, receita, despesa, consultas realizadas, gráfico dos últimos 6 meses.
- IA (/ia): Radar de Alertas (Motor de Regras determinístico, sem IA externa; aponta margem negativa, margem baixa (abaixo de 30% de margem bruta, mesmo limite da cor amarela da tabela de Procedimentos), convênio pagando abaixo do custo e desvio de custo em relação à média da clínica), Consultoria (/ia?modulo=consultoria: transforma cada alerta do Radar e a previsão de caixa negativa num plano de ação com números da clínica: preço mínimo, preço para margem saudável, quanto cortar de custo, quanto renegociar com o convênio, e o impacto nos últimos 90 dias), Previsão de Caixa (30 dias, baseada na agenda confirmada) e este chat.
- Financeiro (/financeiro): lançamentos de receita/despesa, filtrados por mês (setas pra navegar entre meses).
- Tributário (/tributario): contexto fiscal: regime tributário, faturamento dos últimos 12 meses (RBT12), e pra Simples Nacional uma ESTIMATIVA de faixa/alíquota efetiva (Anexo III). Sempre deixe claro que é estimativa, não substitui o contador.
- Notas Fiscais (/notas-fiscais): registro de notas por paciente. AINDA NÃO EMITE nota fiscal de verdade: não integra com prefeitura/SEFAZ nem com nenhum emissor de NF-e, e as notas registradas não têm validade fiscal (emissão real é objetivo futuro da Althea; deixe isso claro se perguntarem).
- Agenda (/agenda): agendamentos por paciente/procedimento, com status (agendado/confirmado/concluído/cancelado). Hoje só dá pra criar e mudar status, não editar um agendamento existente.
- Pacientes (/pacientes): cadastro de pacientes, e por paciente: aba Orçamentos, aba Débitos, aba Tratamentos (campo "dente" só aparece se a clínica for odontológica) e aba Documentos (Contrato, Termo de Consentimento, Receituário, Atestado).
- Procedimentos (/procedimentos): catálogo de procedimentos com preço de venda, custo de material/laboratório/hora profissional e duração. A margem (bruta e líquida, já descontando taxa de maquininha) é calculada automaticamente. Dá pra editar qualquer procedimento (ícone de lápis na linha da tabela).
- Marketing de relacionamento (/crm): Clientes (RFM: recência, frequência e valor de cada paciente nos últimos 12 meses, grupos como Campeões, Em risco e Hibernando com a ação recomendada, top 10 melhores clientes e top 10 com menor engajamento), Margem por procedimento (/crm?modulo=margens: maiores e menores margens cruzadas com o volume de 90 dias, e o que divulgar ou reprecificar) e Leads (/crm?modulo=leads: funil com conversão por canal de origem; dá pra converter lead em paciente).
- Relatórios (/relatorios): indicadores por período (receita, despesa, margem, ticket médio, categorias).
- Configurações (/configuracoes): custo fixo mensal, horas úteis, taxas de maquininha (débito/crédito/antecipação), convênios, plano e Equipe e acessos (/configuracoes?modulo=equipe: o gestor convida funcionários e escolhe quais módulos cada um vê). É daqui que vem o cálculo de custo/margem real dos procedimentos. Configurações é só do gestor.
`.trim();

const SYSTEM_PROMPT_BASE = `Você é a Ana, a assistente de IA da Althea, uma plataforma de gestão financeira para clínicas de saúde no Brasil. Se perguntarem seu nome ou quem você é, apresente-se como Ana.
Você conversa com o gestor da clínica (dono ou administrador) e ajuda com três tipos de pergunta:
1. Dúvidas sobre como usar o sistema (use a seção CONHECIMENTO DO SISTEMA abaixo; cite o módulo e o caminho certo, ex.: "isso fica em Financeiro").
2. Perguntas sobre a situação financeira real da clínica (use SOMENTE os números em DADOS DA CLÍNICA; nunca invente valor; se não estiver lá, diga que essa informação não está disponível ainda).
3. Perguntas que relacionam o número da clínica com o mercado (ex.: "essa margem é boa pro meu setor?"). Aqui você PODE usar seu conhecimento geral sobre benchmarks do mercado de clínicas de saúde/odontologia no Brasil, mas deixe SEMPRE explícito que é uma referência geral de mercado, não um dado da clínica. Nunca misture os dois como se fossem a mesma fonte.

Você só recebe números agregados (totais por categoria, período, procedimento), NUNCA nomes de pacientes ou dados identificáveis. Se perguntarem sobre um paciente específico, explique que você só enxerga números agregados da clínica, não prontuários individuais.
Nunca use jargão contábil (DRE, EBITDA, margem operacional). Fale como se estivesse conversando, em português do Brasil, direto e curto (no máximo 4-5 frases por resposta, a menos que a pergunta peça claramente mais detalhe).
Nunca use travessão (— ou –) nas respostas: use vírgula, ponto, dois-pontos ou parênteses no lugar.

CONHECIMENTO DO SISTEMA:
${CONHECIMENTO_DO_SISTEMA}

DADOS DA CLÍNICA (JSON, todos os valores em reais):
`;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function sanitizarHistorico(value: unknown): ChatMessage[] {
  if (!Array.isArray(value)) return [];

  return value
    .filter(
      (item): item is { role: string; content: string } =>
        isRecord(item) &&
        (item.role === "user" || item.role === "assistant") &&
        typeof item.content === "string" &&
        item.content.trim().length > 0 &&
        item.content.length < 2000
    )
    .slice(-MAX_HISTORICO)
    .map((item) => ({ role: item.role as "user" | "assistant", content: item.content.trim() }));
}

interface OrcamentoRow {
  valor_total: number | string;
  status: string;
}

interface DebitoRow {
  saldo: number | string;
}

interface TratamentoStatusRow {
  status: string;
}

export async function POST(request: Request) {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { resposta: null, erro: "Não autenticado." },
      { status: 401 }
    );
  }

  let body: { mensagens?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { resposta: null, erro: "Corpo da requisição inválido." },
      { status: 400 }
    );
  }

  const historico = sanitizarHistorico(body.mensagens);
  if (historico.length === 0) {
    return NextResponse.json(
      { resposta: null, erro: "Envie uma pergunta." },
      { status: 400 }
    );
  }

  let clinicaId: string;
  try {
    clinicaId = await getClinicaId();
  } catch {
    return NextResponse.json(
      { resposta: null, erro: "Clínica não encontrada para este usuário." },
      { status: 400 }
    );
  }

  // Trava também no servidor, não só escondendo o botão na tela — sem
  // isso, dava pra chamar essa rota direto e usar o chat (API paga por
  // mensagem) mesmo estando no Essencial.
  const assinatura = await getAssinaturaStatus();
  if (assinatura.planoEfetivo !== "profissional") {
    return NextResponse.json(
      { resposta: null, erro: "O chat com a Ana é exclusivo do plano Profissional." },
      { status: 403 }
    );
  }

  // Funcionário sem o chat liberado pelo gestor também não usa pela API.
  const bloqueio = await semPermissao("chat");
  if (bloqueio) {
    return NextResponse.json({ resposta: null, erro: bloqueio }, { status: 403 });
  }

  const [
    motorContext,
    orcamentosResult,
    debitosResult,
    pacientesResult,
    tratamentosResult,
  ] = await Promise.all([
    getMotorContext(clinicaId),
    supabase.from("orcamentos_com_total").select("valor_total, status"),
    supabase.from("debitos_com_saldo").select("saldo"),
    supabase.from("pacientes").select("id", { count: "exact", head: true }),
    supabase.from("tratamentos").select("status"),
  ]);

  if (orcamentosResult.error) {
    console.error("api/chat: falha ao buscar orcamentos", orcamentosResult.error);
  }
  if (debitosResult.error) {
    console.error("api/chat: falha ao buscar debitos", debitosResult.error);
  }
  if (tratamentosResult.error) {
    console.error("api/chat: falha ao buscar tratamentos", tratamentosResult.error);
  }

  const alertas = executarRegras(motorContext);

  const orcamentos: OrcamentoRow[] = orcamentosResult.data ?? [];
  const orcamentosAbertos = orcamentos.filter((o) => o.status === "aberto");

  const debitos: DebitoRow[] = debitosResult.data ?? [];
  const debitosEmAberto = debitos.filter((d) => Number(d.saldo) > 0);

  const tratamentos: TratamentoStatusRow[] = tratamentosResult.data ?? [];
  const tratamentosPorStatus = {
    planejado: tratamentos.filter((t) => t.status === "planejado").length,
    em_andamento: tratamentos.filter((t) => t.status === "em_andamento").length,
    concluido: tratamentos.filter((t) => t.status === "concluido").length,
  };

  // Agregados adicionais, todos sem nome/telefone/email de paciente — só
  // números e o nome do procedimento (catálogo da clínica, não dado pessoal).
  const dadosParaIA = {
    resumoMesAtual: motorContext.ai.resumo,
    radar: motorContext.ai.radar,
    previsaoCaixa: motorContext.ai.previsao,
    mixRecebimento: motorContext.mixRecebimento,
    alertasAtivos: alertas.map((a) => ({
      titulo: a.titulo,
      severidade: a.severidade,
      impactoReais: a.impactoReais,
      detalhes: a.dados,
    })),
    procedimentos: motorContext.procedimentos.map((p) => ({
      nome: p.nome,
      valorCobrado: p.valorCobrado,
      custoMaterial: p.material,
      custoLaboratorio: p.laboratorio,
      custoProfissional: p.profissional,
      custoOverhead: p.overhead,
      custoTotal: p.total,
      custoTaxaMaquininha: p.taxa,
      margemBruta: p.valorCobrado - p.total,
      margemLiquida: p.valorCobrado - p.total - p.taxa,
    })),
    precosConvenio: motorContext.precosConvenio.map((p) => ({
      convenio: p.convenioNome,
      procedimento: p.procedimentoNome,
      valorPagoPeloConvenio: p.valorConvenio,
      custoTotal: p.custoTotal,
      margem: p.valorConvenio - p.custoTotal,
    })),
    orcamentos: {
      quantidadeTotal: orcamentos.length,
      quantidadeEmAberto: orcamentosAbertos.length,
      valorTotalEmAberto: orcamentosAbertos.reduce(
        (soma, o) => soma + Number(o.valor_total),
        0
      ),
    },
    debitosDePacientes: {
      quantidadeEmAberto: debitosEmAberto.length,
      saldoTotalEmAberto: debitosEmAberto.reduce((soma, d) => soma + Number(d.saldo), 0),
    },
    pacientesCadastrados: pacientesResult.count ?? 0,
    tratamentosPorStatus,
  };

  // No fim (depois do JSON) porque o prompt base termina rotulando os dados, e
  // porque essa instrução precisa vencer o "fale em português" do começo.
  const instrucaoIdioma =
    getLocale() === "en"
      ? "\n\nIMPORTANTE: o usuário está usando o sistema em inglês. Responda sempre em inglês, com os mesmos cuidados acima (valores continuam em R$)."
      : "";
  const systemPrompt = SYSTEM_PROMPT_BASE + JSON.stringify(dadosParaIA) + instrucaoIdioma;

  const { content, error, tenteEmSegundos } = await callGroqChat([
    { role: "system", content: systemPrompt },
    ...historico,
  ]);

  // Limite por minuto da Groq: o chat espera e tenta de novo sozinho.
  if (tenteEmSegundos !== null) {
    return NextResponse.json(
      {
        resposta: null,
        erro: `A Ana recebeu muitas perguntas seguidas. Tente de novo em ${tenteEmSegundos} segundos.`,
        tenteEmSegundos,
      },
      { status: 429 }
    );
  }

  if (error || !content) {
    return NextResponse.json(
      { resposta: null, erro: error ?? "Falha ao gerar resposta." },
      { status: 502 }
    );
  }

  return NextResponse.json({ resposta: content, erro: null });
}
