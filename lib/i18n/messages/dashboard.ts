import type { AlertaMensagem, ComponenteCusto } from "@/lib/motor/types";
import type { DestinoPlano, PassoAcao } from "@/lib/consultoria/plano-acao";
import { formatCurrency as brl } from "@/lib/format";

function pct(valor: number, decimal: "," | "."): string {
  return valor.toFixed(1).replace(".", decimal);
}

const DICAS_PT: Record<ComponenteCusto, string> = {
  material:
    "**Material:** renegocie com o fornecedor, compre em maior volume e padronize o kit do procedimento para cortar desperdício.",
  laboratorio: "**Laboratório:** peça orçamento em pelo menos mais um laboratório e negocie preço por volume.",
  profissional:
    "**Hora profissional:** revise o tempo cadastrado do procedimento e veja se parte das etapas pode ser feita por um auxiliar.",
  overhead:
    "**Custo fixo rateado:** ele cresce com a duração. Reduza o tempo de cadeira do procedimento ou aumente a ocupação da agenda.",
  taxa: "**Taxa da maquininha:** incentive PIX ou débito (por exemplo, um pequeno desconto à vista), renegocie as taxas e evite antecipar recebíveis sem necessidade.",
};

const DICAS_EN: Record<ComponenteCusto, string> = {
  material: "**Materials:** renegotiate with your supplier, buy in larger volumes and standardize the procedure kit to cut waste.",
  laboratorio: "**Lab:** get a quote from at least one more lab and negotiate volume pricing.",
  profissional:
    "**Professional time:** review the procedure's registered duration and see whether some steps can be done by an assistant.",
  overhead:
    "**Allocated fixed cost:** it grows with duration. Cut the procedure's chair time or increase schedule occupancy.",
  taxa: "**Card fee:** encourage PIX or debit (for example, a small cash discount), renegotiate fees and avoid advancing receivables unless needed.",
};

const COMPONENTES_PT: Record<ComponenteCusto, string> = {
  material: "material",
  laboratorio: "laboratório",
  profissional: "hora profissional",
  overhead: "custo fixo rateado",
  taxa: "taxa da maquininha",
};

const COMPONENTES_EN: Record<ComponenteCusto, string> = {
  material: "materials",
  laboratorio: "lab",
  profissional: "professional time",
  overhead: "allocated fixed cost",
  taxa: "card fee",
};

const pt = {
  titulo: "Dashboard",
  saudacao: { manha: "Bom dia", tarde: "Boa tarde", noite: "Boa noite" },
  heroCaixa: (saudacao: string, saudavel: boolean) =>
    `${saudacao}. O caixa da clínica está ${saudavel ? "saudável" : "pedindo atenção"} este mês.`,
  heroCaixaPartes: (saudacao: string, saudavel: boolean) => ({
    inicio: `${saudacao}. O caixa da clínica está `,
    destaque: saudavel ? "saudável este mês." : "pedindo atenção este mês.",
  }),
  heroVariacao: (variacao: number) =>
    `Lucro líquido ${variacao >= 0 ? "acima" : "abaixo"} do mês anterior em ${pct(Math.abs(variacao), ",")}%.`,
  heroSemComparativo: "Ainda não há mês anterior completo para comparar.",
  lucroDoMes: "Lucro líquido do mês",
  vsMesAnterior: "vs mês anterior",
  alertasAtivos: (n: number) => `${n} ${n === 1 ? "alerta ativo" : "alertas ativos"} no Radar da IA`,
  verDetalhes: "Ver detalhes →",
  receitaMes: "Receita do mês",
  despesasMes: "Despesas do mês",
  lucroLiquido: "Lucro líquido",
  consultas: "Consultas realizadas",
  semComparativo: "Sem comparativo do mês anterior",
  grafico: "Receita x Despesa nos últimos 6 meses",
  receita: "Receita",
  despesa: "Despesa",
  ultimosLancamentos: "Últimos lançamentos",
  semLancamentos: "Nenhum lançamento registrado ainda.",
  semDadosEquipe: {
    titulo: "A clínica ainda não tem lançamentos",
    texto: "Os números aparecem aqui assim que o gestor ou a equipe registrarem receitas, despesas ou atendimentos.",
  },
  passos: {
    titulo: "Bem-vindo à Althea",
    texto: "Sua clínica ainda não tem dados. Siga os passos abaixo para começar a ver receita, custo real e margem em tempo real.",
    progresso: (feitos: number, total: number) => `${feitos} de ${total} concluídos`,
    concluido: "Concluído",
    itens: [
      { titulo: "Configure o custo fixo", descricao: "Aluguel, folha, contador e outras despesas fixas da clínica." },
      { titulo: "Cadastre procedimentos", descricao: "Preço, duração e custos de cada procedimento que a clínica realiza." },
      { titulo: "Registre lançamentos", descricao: "Receitas e despesas do dia a dia para começar a ver o financeiro real." },
    ],
  },
  ia: {
    titulo: "IA",
    subtitulo: "Diagnóstico determinístico da clínica: motor de regras, sem IA externa",
    severidade: "Severidade dos alertas",
    noTotal: (n: number) => `${n} no total`,
    critico: "Crítico",
    atencao: "Atenção",
    chatTitulo: "Converse com o assistente",
    chatSub: "Pergunte sobre a situação financeira da clínica ou como usar o sistema",
    chatUpsell: "Pergunte sobre a situação financeira da clínica, como usar o sistema, ou como seus números se comparam ao mercado.",
  },
  radar: {
    titulo: "Radar de Alertas",
    sub: "Cada alerta nasce de uma regra fixa. Auditável, sem caixa-preta",
    semConfig: "Cadastre o custo fixo e os procedimentos com material, laboratório e hora profissional para o radar começar a avaliar a margem.",
    irProcedimentos: "Ir para Procedimentos",
    semAlertas: "Nenhum alerta no momento. Margem e custo dos procedimentos dentro do esperado.",
    impacto: "Impacto estimado:",
    alerta: (m: AlertaMensagem): string => {
      switch (m.chave) {
        case "margemNegativa":
          return `Margem negativa: ${m.procedimento}`;
        case "margemNegativaConvenio":
          return `${m.convenio} paga abaixo do custo: ${m.procedimento}`;
        case "margemBaixa":
          return `Margem baixa: ${m.procedimento} (${pct(m.percent, ",")}%)`;
        case "margemCritica":
          return `Margem crítica: ${m.procedimento} (${pct(m.percent, ",")}%)`;
        case "desvioComponente":
          return `${m.procedimento}: ${COMPONENTES_PT[m.componente]} acima da média`;
      }
    },
  },
  previsao: {
    titulo: "Previsão de Caixa · 30 dias",
    sub: "Com base na agenda confirmada",
    saldoProjetado: "saldo projetado ao fim do período",
    receitaConfirmada: "Receita de consultas já confirmadas",
    consultasConfirmadas: "Consultas confirmadas no período",
    despesaMedia: "Despesa média diária (últimos 30d)",
    composicao: "Como o saldo é calculado",
    saldoUltimos30: "Saldo líquido dos últimos 30 dias",
    despesaPrevista: "Despesa prevista (média diária × 30)",
    resultado: "Saldo projetado",
  },
  consultoria: {
    sub: "O que fazer com cada ponto do diagnóstico, calculado com os números da sua clínica. Regras fixas, sem IA externa.",
    semPlanosTitulo: "Nada para corrigir agora",
    semPlanos: "Nenhum alerta no Radar e a previsão de caixa dos próximos 30 dias está positiva.",
    semPlanosDica: "Revise preços e custos a cada 3 meses, ou sempre que fornecedor, laboratório ou convênio mudarem valores.",
    resumo: (total: number, criticos: number) =>
      `${total} plano${total === 1 ? "" : "s"} de ação · ${criticos} crítico${criticos === 1 ? "" : "s"}`,
    comeceAqui: "Comece por aqui",
    critico: "Crítico",
    atencao: "Atenção",
    caixaTitulo: "Previsão de caixa negativa nos próximos 30 dias",
    porAtendimento: (valor: number) => `Impacto: **${brl(valor)}** por atendimento`,
    noPeriodo: (valor: number, atendimentos: number) =>
      `**${brl(valor)}** nos últimos 90 dias (${atendimentos} atendimento${atendimentos === 1 ? "" : "s"})`,
    semAtendimentos: "nenhum atendimento nos últimos 90 dias",
    oQueFazer: "O que fazer",
    quandoResolver: "Quando os números mudarem, o alerta sai sozinho do Radar e daqui.",
    verPlano: "Ver o plano de ação na Consultoria →",
    destinos: {
      procedimentos: "Ajustar preço e custos em Procedimentos",
      convenios: "Ajustar valores em Convênios",
      custos: "Revisar taxas em Custos e taxas",
      financeiro: "Ver lançamentos no Financeiro",
    } as Record<DestinoPlano, string>,
    passo: (p: PassoAcao): string => {
      switch (p.chave) {
        case "precoMinimo":
          return `Pare o prejuízo: o preço precisa ser de pelo menos **${brl(p.precoMinimo)}** (hoje é ${brl(p.precoAtual)}). Abaixo disso, cada atendimento tira dinheiro da clínica.`;
        case "precoSaudavel":
          return `Para sair do alerta, cobre **${brl(p.precoSugerido)}** ou mais (hoje é ${brl(p.precoAtual)}). É o preço que deixa mais de ${p.margemAlvo}% de margem bruta.`;
        case "cortarCusto":
          return `Se o preço não puder subir, o custo precisa cair **${brl(p.corte)}** por atendimento. O que mais pesa hoje é ${COMPONENTES_PT[p.maiorComponente]} (${brl(p.valorMaiorComponente)}).`;
        case "dicaComponente":
          return DICAS_PT[p.componente];
        case "voltarMedia":
          return `${COMPONENTES_PT[p.componente][0].toUpperCase()}${COMPONENTES_PT[p.componente].slice(1)} está em **${brl(p.valorAtual)}** por atendimento, contra ${brl(p.media)} na média dos outros procedimentos. Trazer para a média economiza **${brl(p.valorAtual - p.media)}** por atendimento.`;
        case "portaEntrada":
          return "Se esse procedimento atrai pacientes que depois fazem outros tratamentos, pode valer mantê-lo como porta de entrada. Mas decida sabendo quanto ele custa.";
        case "renegociarConvenio":
          return `Renegocie com ${p.convenio}: hoje paga ${brl(p.valorAtual)}. O mínimo para não ter prejuízo é **${brl(p.valorMinimo)}**; para margem saudável, **${brl(p.valorSaudavel)}**.`;
        case "limitarConvenio":
          return `Enquanto não renegociar, limite as vagas desse procedimento pelo ${p.convenio} na agenda e priorize particulares.`;
        case "caixaProjecao":
          return `Com a receita já confirmada (${brl(p.receitaConfirmada)}) e a despesa prevista (${brl(p.despesaPrevista)} em 30 dias), o caixa fecha o período em **${brl(p.saldoProjetado)}**.`;
        case "caixaAgenda":
          return `Confirme os horários em aberto: hoje são **${p.confirmados}** consulta${p.confirmados === 1 ? "" : "s"} confirmada${p.confirmados === 1 ? "" : "s"} nos próximos 30 dias, e cada confirmação entra na previsão.`;
        case "caixaDebitos":
          return "Cobre os débitos em aberto dos pacientes (aba Débitos, em Pacientes) e ofereça PIX para receber mais rápido.";
        case "caixaDespesas":
          return `Revise as despesas: a média é de **${brl(p.despesaMediaDiaria)}** por dia. Adie o que não for essencial até a previsão voltar ao positivo.`;
      }
    },
  },
};

export type DashboardMessages = typeof pt;

const en: DashboardMessages = {
  titulo: "Dashboard",
  saudacao: { manha: "Good morning", tarde: "Good afternoon", noite: "Good evening" },
  heroCaixa: (saudacao: string, saudavel: boolean) =>
    `${saudacao}. Your clinic's cash is ${saudavel ? "healthy" : "asking for attention"} this month.`,
  heroCaixaPartes: (saudacao: string, saudavel: boolean) => ({
    inicio: `${saudacao}. Your clinic's cash is `,
    destaque: saudavel ? "healthy this month." : "asking for attention this month.",
  }),
  heroVariacao: (variacao: number) =>
    `Net profit ${variacao >= 0 ? "up" : "down"} ${pct(Math.abs(variacao), ".")}% from last month.`,
  heroSemComparativo: "There isn't a full previous month to compare yet.",
  lucroDoMes: "Net profit this month",
  vsMesAnterior: "vs last month",
  alertasAtivos: (n: number) => `${n} active ${n === 1 ? "alert" : "alerts"} on the AI Radar`,
  verDetalhes: "See details →",
  receitaMes: "Revenue this month",
  despesasMes: "Expenses this month",
  lucroLiquido: "Net profit",
  consultas: "Completed appointments",
  semComparativo: "No comparison with last month",
  grafico: "Revenue vs Expenses over the last 6 months",
  receita: "Revenue",
  despesa: "Expenses",
  ultimosLancamentos: "Latest entries",
  semLancamentos: "No entries recorded yet.",
  semDadosEquipe: {
    titulo: "The clinic has no entries yet",
    texto: "Numbers show up here as soon as the manager or the team record revenue, expenses or appointments.",
  },
  passos: {
    titulo: "Welcome to Althea",
    texto: "Your clinic has no data yet. Follow the steps below to start seeing revenue, real cost and margin in real time.",
    progresso: (feitos: number, total: number) => `${feitos} of ${total} done`,
    concluido: "Done",
    itens: [
      { titulo: "Set up fixed costs", descricao: "Rent, payroll, accountant and the clinic's other fixed expenses." },
      { titulo: "Add procedures", descricao: "Price, duration and costs of each procedure your clinic performs." },
      { titulo: "Record entries", descricao: "Day-to-day revenue and expenses to start seeing your real finances." },
    ],
  },
  ia: {
    titulo: "AI",
    subtitulo: "Deterministic diagnosis of your clinic: rules engine, no external AI",
    severidade: "Alert severity",
    noTotal: (n: number) => `${n} in total`,
    critico: "Critical",
    atencao: "Warning",
    chatTitulo: "Talk to the assistant",
    chatSub: "Ask about your clinic's finances or how to use the system",
    chatUpsell: "Ask about your clinic's finances, how to use the system, or how your numbers compare to the market.",
  },
  radar: {
    titulo: "Alert Radar",
    sub: "Every alert comes from a fixed rule. Auditable, no black box",
    semConfig: "Set up fixed costs and procedures with materials, lab and professional time so the radar can start evaluating margins.",
    irProcedimentos: "Go to Procedures",
    semAlertas: "No alerts right now. Procedure margins and costs are within expectations.",
    impacto: "Estimated impact:",
    alerta: (m: AlertaMensagem): string => {
      switch (m.chave) {
        case "margemNegativa":
          return `Negative margin: ${m.procedimento}`;
        case "margemNegativaConvenio":
          return `${m.convenio} pays below cost: ${m.procedimento}`;
        case "margemBaixa":
          return `Low margin: ${m.procedimento} (${pct(m.percent, ".")}%)`;
        case "margemCritica":
          return `Critical margin: ${m.procedimento} (${pct(m.percent, ".")}%)`;
        case "desvioComponente":
          return `${m.procedimento}: ${COMPONENTES_EN[m.componente]} above average`;
      }
    },
  },
  previsao: {
    titulo: "Cash Forecast · 30 days",
    sub: "Based on confirmed appointments",
    saldoProjetado: "projected balance at the end of the period",
    receitaConfirmada: "Revenue from confirmed appointments",
    consultasConfirmadas: "Confirmed appointments in the period",
    despesaMedia: "Average daily expense (last 30d)",
    composicao: "How the balance is calculated",
    saldoUltimos30: "Net balance of the last 30 days",
    despesaPrevista: "Projected expenses (daily average × 30)",
    resultado: "Projected balance",
  },
  consultoria: {
    sub: "What to do about each point of the diagnosis, calculated with your clinic's own numbers. Fixed rules, no external AI.",
    semPlanosTitulo: "Nothing to fix right now",
    semPlanos: "No alerts on the Radar and the cash forecast for the next 30 days is positive.",
    semPlanosDica: "Review prices and costs every 3 months, or whenever a supplier, lab or insurer changes their prices.",
    resumo: (total: number, criticos: number) =>
      `${total} action plan${total === 1 ? "" : "s"} · ${criticos} critical`,
    comeceAqui: "Start here",
    critico: "Critical",
    atencao: "Warning",
    caixaTitulo: "Negative cash forecast for the next 30 days",
    porAtendimento: (valor: number) => `Impact: **${brl(valor)}** per appointment`,
    noPeriodo: (valor: number, atendimentos: number) =>
      `**${brl(valor)}** over the last 90 days (${atendimentos} appointment${atendimentos === 1 ? "" : "s"})`,
    semAtendimentos: "no appointments in the last 90 days",
    oQueFazer: "What to do",
    quandoResolver: "Once the numbers change, the alert disappears from the Radar and from here on its own.",
    verPlano: "See the action plan in Consulting →",
    destinos: {
      procedimentos: "Adjust price and costs in Procedures",
      convenios: "Adjust amounts in Health insurers",
      custos: "Review fees in Costs and fees",
      financeiro: "See entries in Finance",
    },
    passo: (p: PassoAcao): string => {
      switch (p.chave) {
        case "precoMinimo":
          return `Stop the loss: the price must be at least **${brl(p.precoMinimo)}** (today it's ${brl(p.precoAtual)}). Below that, every appointment takes money out of the clinic.`;
        case "precoSaudavel":
          return `To clear the alert, charge **${brl(p.precoSugerido)}** or more (today it's ${brl(p.precoAtual)}). That's the price that leaves more than ${p.margemAlvo}% gross margin.`;
        case "cortarCusto":
          return `If the price can't go up, the cost needs to drop by **${brl(p.corte)}** per appointment. The biggest cost today is ${COMPONENTES_EN[p.maiorComponente]} (${brl(p.valorMaiorComponente)}).`;
        case "dicaComponente":
          return DICAS_EN[p.componente];
        case "voltarMedia":
          return `${COMPONENTES_EN[p.componente][0].toUpperCase()}${COMPONENTES_EN[p.componente].slice(1)} is at **${brl(p.valorAtual)}** per appointment, versus ${brl(p.media)} on average across the other procedures. Bringing it to the average saves **${brl(p.valorAtual - p.media)}** per appointment.`;
        case "portaEntrada":
          return "If this procedure brings in patients who later do other treatments, it may be worth keeping as an entry point. Just decide knowing what it costs.";
        case "renegociarConvenio":
          return `Renegotiate with ${p.convenio}: today they pay ${brl(p.valorAtual)}. The minimum to avoid a loss is **${brl(p.valorMinimo)}**; for a healthy margin, **${brl(p.valorSaudavel)}**.`;
        case "limitarConvenio":
          return `Until you renegotiate, limit this procedure's ${p.convenio} slots in the schedule and prioritize private patients.`;
        case "caixaProjecao":
          return `With revenue already confirmed (${brl(p.receitaConfirmada)}) and projected expenses (${brl(p.despesaPrevista)} over 30 days), cash ends the period at **${brl(p.saldoProjetado)}**.`;
        case "caixaAgenda":
          return `Confirm open slots: right now there ${p.confirmados === 1 ? "is" : "are"} **${p.confirmados}** confirmed appointment${p.confirmados === 1 ? "" : "s"} in the next 30 days, and every confirmation counts in the forecast.`;
        case "caixaDebitos":
          return "Collect patients' open balances (Balances tab, in Patients) and offer PIX to get paid faster.";
        case "caixaDespesas":
          return `Review expenses: the average is **${brl(p.despesaMediaDiaria)}** per day. Postpone what isn't essential until the forecast is positive again.`;
      }
    },
  },
};

export const dashboard = { pt, en };
