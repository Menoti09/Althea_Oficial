import type { AlertaMensagem, ComponenteCusto } from "@/lib/motor/types";

function pct(valor: number, decimal: "," | "."): string {
  return valor.toFixed(1).replace(".", decimal);
}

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
};

export const dashboard = { pt, en };
