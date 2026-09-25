// Estrutura comum da área logada: menu, chat, telas de upgrade, card do
// plano, carregamento.

const pt = {
  nav: {
    dashboard: "Dashboard",
    ia: "IA",
    financeiro: "Financeiro",
    tributario: "Tributário",
    notasFiscais: "Notas Fiscais",
    agenda: "Agenda",
    pacientes: "Pacientes",
    procedimentos: "Procedimentos",
    crm: "CRM",
    relatorios: "Relatórios",
    configuracoes: "Configurações",
    mais: "Mais",
    menu: "Menu",
    abrirMenu: "Abrir menu",
    fecharMenu: "Fechar menu",
    navegacao: "Navegação principal",
    testeGratis: "Teste grátis",
    diasRestantes: (dias: number) => `${dias}d restantes`,
    sair: "Sair",
    saindo: "Saindo...",
  },
  carregando: "Carregando...",
  chat: {
    titulo: "Assistente Althea",
    abrir: "Abrir chat",
    fechar: "Fechar chat",
    exclusivo: "O chat com IA é exclusivo do plano Profissional.",
    intro: "Pergunte sobre a situação financeira da sua clínica ou como usar o sistema.",
    sugestoes: ["Quanto lucrei esse mês?", "Onde estou perdendo dinheiro?", "Qual minha previsão de caixa?"],
    digitando: "Digitando...",
    placeholder: "Digite sua pergunta...",
    enviar: "Enviar",
    semResposta: "Não foi possível responder agora.",
    falhaConexao: "Falha de conexão. Tente novamente.",
  },
  upsell: {
    disponivel: "Disponível no plano Profissional",
    upgrade: "Fazer upgrade",
    verPlanos: "Ver todos os planos",
  },
  plano: {
    trial: (dias: number | null) =>
      `Teste grátis — acesso completo${dias !== null ? ` (faltam ${dias} dia${dias === 1 ? "" : "s"})` : ""}`,
    ativo: (nome: string) => `Plano ${nome} ativo`,
    depoisDoTeste: (nome: string) => `Depois do teste, você continua no plano ${nome}.`,
    semPlano: "Nenhum plano escolhido ainda — escolha um antes do teste acabar para não perder acesso.",
    porMes: (preco: number) => `R$ ${preco}/mês.`,
    verPlanos: "Ver planos",
    upgrade: "Fazer upgrade",
  },
};

export type ShellMessages = typeof pt;

const en: ShellMessages = {
  nav: {
    dashboard: "Dashboard",
    ia: "AI",
    financeiro: "Finance",
    tributario: "Taxes",
    notasFiscais: "Invoices",
    agenda: "Schedule",
    pacientes: "Patients",
    procedimentos: "Procedures",
    crm: "CRM",
    relatorios: "Reports",
    configuracoes: "Settings",
    mais: "More",
    menu: "Menu",
    abrirMenu: "Open menu",
    fecharMenu: "Close menu",
    navegacao: "Main navigation",
    testeGratis: "Free trial",
    diasRestantes: (dias: number) => `${dias}d left`,
    sair: "Log out",
    saindo: "Logging out...",
  },
  carregando: "Loading...",
  chat: {
    titulo: "Althea Assistant",
    abrir: "Open chat",
    fechar: "Close chat",
    exclusivo: "The AI chat is exclusive to the Professional plan.",
    intro: "Ask about your clinic's finances or how to use the system.",
    sugestoes: ["How much did I make this month?", "Where am I losing money?", "What's my cash forecast?"],
    digitando: "Typing...",
    placeholder: "Type your question...",
    enviar: "Send",
    semResposta: "Couldn't answer right now.",
    falhaConexao: "Connection failed. Please try again.",
  },
  upsell: {
    disponivel: "Available on the Professional plan",
    upgrade: "Upgrade",
    verPlanos: "See all plans",
  },
  plano: {
    trial: (dias: number | null) =>
      `Free trial — full access${dias !== null ? ` (${dias} day${dias === 1 ? "" : "s"} left)` : ""}`,
    ativo: (nome: string) => `${nome} plan active`,
    depoisDoTeste: (nome: string) => `After the trial, you'll stay on the ${nome} plan.`,
    semPlano: "No plan chosen yet — pick one before the trial ends so you don't lose access.",
    porMes: (preco: number) => `R$ ${preco}/month.`,
    verPlanos: "See plans",
    upgrade: "Upgrade",
  },
};

export const shell = { pt, en };
