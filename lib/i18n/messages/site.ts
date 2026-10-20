// Textos do site público: landing, planos, privacidade (cabeçalho/rodapé).
// Negrito dentro de frases usa **marcação** e é renderizado por lib/i18n/rich.

const pt = {
  nav: {
    produto: "Produto",
    metodologia: "Metodologia",
    planos: "Planos",
    seguranca: "Segurança",
    faq: "Perguntas frequentes",
    entrar: "Entrar",
    criarConta: "Criar conta",
  },
  hero: {
    tituloAntes: "O único ",
    tituloDestaque: "motor financeiro determinístico",
    tituloDepois: " feito para sua clínica lucrar mais",
    texto:
      "Não importa o tamanho da sua clínica: com a **Althea** você sabe exatamente onde está o lucro, procedimento por procedimento, sem planilha e sem estimativa.",
    ctaTeste: "Testar grátis por 30 dias",
    ctaEspecialista: "Fale com um especialista",
  },
  problemas: {
    titulo: "O motor financeiro ideal para os principais desafios da sua clínica",
    cards: [
      { t: "Margem por procedimento", d: "Você sabe se algum procedimento gera prejuízo depois do custo fixo?" },
      { t: "Rateio de custo fixo", d: "Seu preço já embute a hora-cadeira, ou é só uma estimativa?" },
      { t: "Taxa de maquininha", d: "Débito, crédito à vista e parcelado: cada um corta uma fatia diferente do recebido." },
      { t: "Detecção de desvio", d: "Algum procedimento custa mais que a média da própria clínica, sem ninguém notar?" },
    ],
    ctaTitulo: "Vamos dar o próximo passo?",
    ctaTexto: "Fale conosco e veja como resolvemos esses desafios na prática.",
    segurancaTitulo: "Segurança dos dados",
    segurancaTexto: "Seus dados financeiros ficam isolados por construção, não só por política de acesso?",
  },
  form: {
    titulo: "Comece agora",
    texto:
      "Ao preencher o formulário, um dos nossos especialistas entra em contato para demonstrar a Althea, adequando às necessidades da sua clínica.",
    nome: "Nome",
    nomePh: "Seu nome",
    email: "E-mail",
    whatsapp: "WhatsApp",
    clinica: "Nome da clínica",
    clinicaPh: "Sua clínica",
    enviado: "Recebemos seus dados. Obrigado!",
    enviando: "Enviando…",
    proximo: "Próximo",
    erro: "Não foi possível enviar agora. Tente novamente ou fale conosco diretamente pelo WhatsApp.",
    prefere: "Prefere falar direto?",
    chama: "Falar pelo WhatsApp",
    sucessoTitulo: "Recebemos seu contato!",
    sucessoTexto: "Um especialista da Althea entrará em contato pelo WhatsApp em até 1 dia útil. Se preferir, fale conosco agora mesmo.",
    sucessoWhats: "Falar agora no WhatsApp",
  },
  metodologia: {
    titulo: "Soluções pensadas sob medida para a inteligência financeira da sua clínica",
    cats: [
      {
        eyebrow: "Motor de Regras",
        tabs: [
          {
            label: "Diagnóstico Determinístico",
            title: "Aqui, o **diagnóstico** é sempre o mesmo, sempre explicável.",
            desc: "Cada alerta nasce de uma regra fixa, não de um modelo probabilístico. O mesmo dado sempre gera o mesmo resultado. Auditável, sem caixa-preta.",
            rows: [["Consulta de Avaliação", "−4,6%"], ["Limpeza / Profilaxia", "18,1%"], ["Prótese Fixa", "42,3%"]],
          },
          {
            label: "Alertas por Severidade",
            title: "Cada alerta tem uma **cor**, e a cor tem um motivo.",
            desc: "Verde é margem saudável, amarelo é abaixo da média, vermelho é prejuízo. Sem ambiguidade sobre o que exige atenção primeiro.",
            rows: [],
          },
          {
            label: "Sem IA Externa",
            title: "Sem chave de API, sem **latência** e sem enviar dados da clínica para fora.",
            desc: "O motor roda dentro da própria aplicação. Nenhum dado financeiro sai do seu ambiente para um provedor de IA externo.",
            rows: [["Latência média", "0ms externo"], ["Chamadas de API", "0"], ["Dado enviado a terceiros", "Nenhum"]],
          },
        ],
      },
      {
        eyebrow: "Cálculo de Margem",
        tabs: [
          {
            label: "Rateio por Hora-Cadeira",
            title: "O custo fixo **rateado** por minuto de cadeira, e não por estimativa.",
            desc: "Aluguel, equipe de apoio e equipamento, tudo dividido pela duração real de cada procedimento.",
            rows: [["Custo fixo mensal", "R$ 30.000"], ["Horas úteis / mês", "176h"], ["Custo por hora-cadeira", "R$ 170,45"]],
          },
          {
            label: "Decomposição de Custo",
            title: "Cinco componentes, **um** por um.",
            desc: "Material, laboratório, hora-profissional, overhead e taxa, decompostos por procedimento e não escondidos em um único número.",
            rows: [],
          },
          {
            label: "Margem em Tempo Real",
            title: "Margem recalculada a **cada** lançamento novo.",
            desc: "Sem planilha desatualizada. O número que você vê é o número de agora.",
            rows: [["Valor cobrado", "R$ 950"], ["Custo total", "R$ 288"], ["Margem líquida", "R$ 662"]],
          },
        ],
      },
      {
        eyebrow: "Gestão Financeira",
        tabs: [
          {
            label: "Receitas e Pagamentos",
            title: "Toda **receita** registrada, categorizada automaticamente.",
            desc: "Acompanhe o que entrou e o que está a receber, e feche o caixa sem conciliar planilhas.",
            rows: [],
          },
          {
            label: "Taxa de Maquininha",
            title: "Débito, crédito, parcelado: cada **taxa** calculada por transação.",
            desc: "A taxa efetiva da maquininha entra na margem antes de fechar o caixa, não depois de olhar o extrato.",
            rows: [["Débito", "1,39%"], ["Crédito à vista", "2,89%"], ["Crédito parcelado", "4,53%"]],
          },
          {
            label: "Fluxo Previsível",
            title: "Saldo projetado para os próximos **30** dias.",
            desc: "Com base em agendamentos confirmados e na média de recebimento diário. Sem adivinhação.",
            rows: [["Saldo líquido (30d)", "R$ 20.820"], ["Receita confirmada", "R$ 12.227"]],
          },
        ],
      },
      {
        eyebrow: "Visão Estratégica",
        tabs: [
          {
            label: "Dashboard Analítico",
            title: "Toda métrica da clínica em uma única **tela**.",
            desc: "Margem, receita, custo e mix de recebimento. Visão holística ou por categoria, sem trocar de sistema.",
            rows: [],
          },
          {
            label: "Radar de Vazamentos",
            title: "Desvio de custo detectado **antes** de virar prejuízo acumulado.",
            desc: "Compara cada procedimento contra a média da própria clínica, e não contra benchmark genérico de mercado.",
            rows: [["Overhead 68% acima da média", "Prótese"], ["Material 20% acima", "Implante"]],
          },
          {
            label: "Resumo Mensal",
            title: "Um **resumo** por mês, pronto para a reunião com o contador.",
            desc: "Radar, recomendações e projeção de caixa, compilados automaticamente, sem montar apresentação manual.",
            rows: [["Setembro · Resumo", "Pronto"], ["Alertas gerados", "4"]],
          },
        ],
      },
    ],
  },
  simples: {
    titulo: "Solução completa e segura: a melhor experiência para sua clínica",
    cards: [
      { t: "Sem instalação, direto no navegador", d: "Acesse de qualquer computador. Nada para baixar e nada para atualizar manualmente." },
      { t: "Motor determinístico, não caixa-preta de IA", d: "Todo alerta tem uma regra explicável por trás: você pode auditar o porquê de cada número." },
      { t: "Já usa outro sistema? A Althea roda em paralelo", d: "Não substitui prontuário nem agenda. Complementa o que você já usa com a inteligência financeira que falta." },
    ],
  },
  seguranca: {
    eyebrow: "Segurança e Privacidade",
    titulo: "Dados financeiros da sua clínica, isolados por construção",
    cards: [
      { t: "Row-Level Security em todas as tabelas", d: "Nenhuma clínica acessa dado de outra. Isso é aplicado no banco de dados, não apenas na aplicação." },
      { t: "Nenhuma chave de acesso privilegiado no código", d: "Toda consulta passa por permissão do usuário autenticado, sem atalho e sem exceção." },
    ],
  },
  comparacao: {
    titulo: "Transforme o caos em clareza com a Althea",
    texto: "Sua clínica merece decisões baseadas em dados reais, e não em planilhas desatualizadas ou opiniões.",
    sem: "Sem a Althea",
    com: "Com a Althea",
    linhas: [
      ["Preço definido por intuição, sem conhecer o custo real de cada procedimento.", "Preço com base no custo real, decomposto em cinco componentes."],
      ["Rateio de custo fixo feito de forma aproximada, quando é feito.", "Custo fixo rateado automaticamente por hora-cadeira."],
      ["Taxa da maquininha descoberta apenas ao consultar o extrato.", "Taxa de cada forma de pagamento calculada antes de fechar o caixa."],
      ["Diagnóstico financeiro dependente de IA externa lendo seus dados.", "Motor de regras determinístico, sem IA externa e sem chave de API."],
      ["Isolamento de dado dependente só de política de acesso.", "Isolamento real por clínica, via Row-Level Security no banco."],
    ],
  },
  planos: {
    eyebrow: "Planos",
    titulo: "Comece gratuitamente. Continue no plano mais adequado.",
    texto: "30 dias grátis, sem necessidade de cartão de crédito. Depois, escolha entre o Essencial e o Profissional, sem fidelidade.",
    paginaTitulo: "Comece gratuitamente. Continue no plano mais adequado à sua clínica.",
    paginaTexto: "30 dias grátis, sem necessidade de cartão de crédito. Depois, escolha entre o Essencial e o Profissional. Sem letras miúdas e sem fidelidade.",
    gratis: "Grátis",
    gratisDesc: "Experimente a Althea por 30 dias, sem compromisso.",
    gratisPeriodo: "/30 dias",
    gratisRecursos: [
      "Todos os módulos, exceto o Marketing de relacionamento (exclusivo do Profissional)",
      "Sem cartão de crédito",
      "Escolha o plano somente ao final do teste",
    ],
    comecarGratis: "Começar grátis",
    porMes: "/mês",
    maisEscolhido: "Mais escolhido",
    testarAssinar: "Testar gratuitamente e assinar depois",
    noTeste: (dias: number | null) =>
      dias === null ? "Você já está no teste grátis" : `Você está no teste grátis: faltam ${dias} dia${dias === 1 ? "" : "s"}`,
    irSistema: "Ir para o sistema",
    terminarCadastro: "Terminar configuração da clínica",
    assinar: (nome: string) => `Assinar o plano ${nome}`,
    planoAtual: "Seu plano atual",
  },
  acesso: {
    titulo: "Controle sua clínica de forma rápida, prática e de qualquer lugar.",
    texto: "A Althea roda no navegador, sem aplicativo para instalar. Acesse o dashboard financeiro do computador do consultório, de casa ou de qualquer dispositivo com internet.",
  },
  rodape: {
    marca: "Motor financeiro determinístico para clínicas multiprofissionais formalizadas no Simples Nacional e no Lucro Presumido.",
    produto: "Produto",
    motor: "Motor de Regras",
    empresa: "Empresa",
    sobre: "Sobre",
    contato: "Contato",
    suporte: "Suporte",
    faleConosco: "Fale conosco",
    direitos: "Todos os direitos reservados.",
    privacidade: "Política de Privacidade",
    lgpd: "LGPD",
  },
};

export type SiteMessages = typeof pt;

const en: SiteMessages = {
  nav: {
    produto: "Product",
    metodologia: "Methodology",
    planos: "Pricing",
    seguranca: "Security",
    faq: "FAQ",
    entrar: "Log in",
    criarConta: "Sign up",
  },
  hero: {
    tituloAntes: "The only ",
    tituloDestaque: "deterministic financial engine",
    tituloDepois: " built to make your clinic more profitable",
    texto:
      "Whatever the size of your clinic, with **Althea** you know exactly where the profit is, procedure by procedure, with no spreadsheets, no guesswork.",
    ctaTeste: "Try free for 30 days",
    ctaEspecialista: "Talk to a specialist",
  },
  problemas: {
    titulo: "The right financial engine for your clinic's biggest challenges",
    cards: [
      { t: "Margin per procedure", d: "Do you know whether any procedure loses money once fixed costs are included?" },
      { t: "Fixed-cost allocation", d: "Does your price already include chair-time cost, or is it just an estimate?" },
      { t: "Card processing fees", d: "Debit, credit and installments: each one takes a different slice of what you receive." },
      { t: "Deviation detection", d: "Is any procedure costing more than your clinic's own average, without anyone noticing?" },
    ],
    ctaTitulo: "Ready for the next step?",
    ctaTexto: "Talk to us and see how we solve these challenges in practice.",
    segurancaTitulo: "Data security",
    segurancaTexto: "Is your financial data isolated by design, not just by access policy?",
  },
  form: {
    titulo: "Get started",
    texto:
      "Fill in the form and one of our specialists will reach out to show you Althea, tailored to your clinic's needs.",
    nome: "Name",
    nomePh: "Your name",
    email: "Email",
    whatsapp: "WhatsApp",
    clinica: "Clinic name",
    clinicaPh: "Your clinic",
    enviado: "Got it, thank you!",
    enviando: "Sending…",
    proximo: "Next",
    erro: "We couldn't send it right now. Try again or message us on WhatsApp.",
    prefere: "Rather talk directly?",
    chama: "Message us on WhatsApp",
    sucessoTitulo: "We got your message!",
    sucessoTexto: "An Althea specialist will reach out on WhatsApp within 1 business day. If you'd rather, message us right now.",
    sucessoWhats: "Message us on WhatsApp now",
  },
  metodologia: {
    titulo: "Solutions built for your clinic's financial intelligence",
    cats: [
      {
        eyebrow: "Rules Engine",
        tabs: [
          {
            label: "Deterministic Diagnosis",
            title: "Here, the **diagnosis** is always the same, always explainable.",
            desc: "Every alert comes from a fixed rule, not a probabilistic model. The same data always produces the same result. Auditable, no black box.",
            rows: [["Initial Consultation", "−4.6%"], ["Cleaning / Prophylaxis", "18.1%"], ["Fixed Prosthesis", "42.3%"]],
          },
          {
            label: "Alerts by Severity",
            title: "Every alert has a **color**, and the color has a reason.",
            desc: "Green is a healthy margin, yellow is below average, red is a loss. No ambiguity about what needs attention first.",
            rows: [],
          },
          {
            label: "No External AI",
            title: "No API key, no **latency**, no clinic data sent outside.",
            desc: "The engine runs inside the application itself. No financial data leaves your environment for an external AI provider.",
            rows: [["Average latency", "0ms external"], ["API calls", "0"], ["Data sent to third parties", "None"]],
          },
        ],
      },
      {
        eyebrow: "Margin Calculation",
        tabs: [
          {
            label: "Chair-Time Allocation",
            title: "Fixed costs **allocated** per chair minute, not by gut feeling.",
            desc: "Rent, support staff and equipment, all divided by the real duration of each procedure.",
            rows: [["Monthly fixed cost", "R$ 30,000"], ["Working hours / month", "176h"], ["Cost per chair hour", "R$ 170.45"]],
          },
          {
            label: "Cost Breakdown",
            title: "Five components, **one** by one.",
            desc: "Materials, lab, professional time, overhead and fees, broken down per procedure, not hidden in a single number.",
            rows: [],
          },
          {
            label: "Real-Time Margin",
            title: "Margin recalculated with **every** new entry.",
            desc: "No outdated spreadsheets. The number you see is the number right now.",
            rows: [["Amount charged", "R$ 950"], ["Total cost", "R$ 288"], ["Net margin", "R$ 662"]],
          },
        ],
      },
      {
        eyebrow: "Financial Management",
        tabs: [
          {
            label: "Revenue and Payments",
            title: "Every **revenue** entry recorded and categorized automatically.",
            desc: "Track what came in and what is still to be received, and close the books without reconciling any spreadsheet.",
            rows: [],
          },
          {
            label: "Card Fees",
            title: "Debit, credit, installments: every **fee** calculated per transaction.",
            desc: "The effective card fee goes into the margin before you close the books, not after you read the statement.",
            rows: [["Debit", "1.39%"], ["Credit (single payment)", "2.89%"], ["Credit (installments)", "4.53%"]],
          },
          {
            label: "Predictable Cash Flow",
            title: "Projected balance for the next **30** days.",
            desc: "Based on confirmed appointments and average daily receipts. Not guesswork.",
            rows: [["Net balance (30d)", "R$ 20,820"], ["Confirmed revenue", "R$ 12,227"]],
          },
        ],
      },
      {
        eyebrow: "Strategic View",
        tabs: [
          {
            label: "Analytics Dashboard",
            title: "Every clinic metric on a single **screen**.",
            desc: "Margin, revenue, cost and payment mix. The whole picture or by category, without switching systems.",
            rows: [],
          },
          {
            label: "Leak Radar",
            title: "Cost deviations caught **before** they pile up into losses.",
            desc: "Compares each procedure against your clinic's own average, not a generic market benchmark.",
            rows: [["Overhead 68% above average", "Prosthesis"], ["Materials 20% above", "Implant"]],
          },
          {
            label: "Monthly Summary",
            title: "One **summary** a month, ready for your accountant meeting.",
            desc: "Radar, recommendations and cash projection, compiled automatically, with no manual slide decks.",
            rows: [["September · Summary", "Ready"], ["Alerts generated", "4"]],
          },
        ],
      },
    ],
  },
  simples: {
    titulo: "A complete and secure solution: the best experience for your clinic",
    cards: [
      { t: "No installation, right in the browser", d: "Access it from any computer. Nothing to download, nothing to update manually." },
      { t: "A deterministic engine, not an AI black box", d: "Every alert has an explainable rule behind it: you can audit the why behind every number." },
      { t: "Already use another system? Althea runs alongside it", d: "It doesn't replace your records or scheduling. It adds the financial intelligence they lack." },
    ],
  },
  seguranca: {
    eyebrow: "Security and Privacy",
    titulo: "Your clinic's financial data, isolated by design",
    cards: [
      { t: "Row-Level Security on every table", d: "No clinic can access another's data. This is enforced in the database, not just in the application." },
      { t: "No privileged access keys in the code", d: "Every query goes through the authenticated user's permissions, with no shortcuts and no exceptions." },
    ],
  },
  comparacao: {
    titulo: "Turn chaos into clarity with Althea",
    texto: "Your clinic deserves decisions based on real data, not outdated spreadsheets or opinions.",
    sem: "Without Althea",
    com: "With Althea",
    linhas: [
      ["Prices set by gut feeling, without knowing each procedure's real cost.", "Prices based on real cost, broken into five components."],
      ["Fixed costs allocated roughly, if at all.", "Fixed costs allocated automatically per chair hour."],
      ["Card fees discovered only when reading the statement.", "Fees for each payment method calculated before closing the books."],
      ["Financial diagnosis relying on external AI reading your data.", "Deterministic rules engine, with no external AI and no API key."],
      ["Data isolation relying only on access policies.", "Real per-clinic isolation, via Row-Level Security in the database."],
    ],
  },
  planos: {
    eyebrow: "Pricing",
    titulo: "Start for free. Stay on the plan that makes sense.",
    texto: "30 days free, no credit card. Then choose Essential or Professional, with no lock-in.",
    paginaTitulo: "Start for free. Stay on the plan that makes sense for your clinic.",
    paginaTexto: "30 days free, no credit card. Then choose Essential or Professional. No catches, no lock-in.",
    gratis: "Free",
    gratisDesc: "Try Althea for 30 days, no strings attached.",
    gratisPeriodo: "/30 days",
    gratisRecursos: [
      "Every module except Relationship marketing (Professional only)",
      "No credit card",
      "Pick a plan only when the trial ends",
    ],
    comecarGratis: "Start for free",
    porMes: "/month",
    maisEscolhido: "Most popular",
    testarAssinar: "Try free, subscribe later",
    noTeste: (dias: number | null) =>
      dias === null ? "You're already on the free trial" : `You're on the free trial: ${dias} day${dias === 1 ? "" : "s"} left`,
    irSistema: "Go to the app",
    terminarCadastro: "Finish setting up your clinic",
    assinar: (nome: string) => `Subscribe to ${nome}`,
    planoAtual: "Your current plan",
  },
  acesso: {
    titulo: "Manage your clinic quickly, easily and from anywhere.",
    texto: "Althea runs in the browser, with no app to install. Open the financial dashboard from the office computer, from home, or from any device with internet.",
  },
  rodape: {
    marca: "Deterministic financial engine for formally registered multi-specialty clinics in Brazil.",
    produto: "Product",
    motor: "Rules Engine",
    empresa: "Company",
    sobre: "About",
    contato: "Contact",
    suporte: "Support",
    faleConosco: "Get in touch",
    direitos: "All rights reserved.",
    privacidade: "Privacy Policy",
    lgpd: "LGPD (data protection)",
  },
};

export const site = { pt, en };
