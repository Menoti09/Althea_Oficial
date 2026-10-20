// Nome, descrição e recursos de cada plano pago. Preço e id ficam em
// lib/planos/config.ts (não mudam com o idioma).

interface PlanoTexto {
  nome: string;
  descricao: string;
  recursos: string[];
}

const pt: Record<"essencial" | "profissional", PlanoTexto> = {
  essencial: {
    nome: "Essencial",
    descricao: "Para a clínica que deseja saber, com precisão, se está realmente lucrando.",
    recursos: [
      "Dashboard financeiro completo",
      "Custo real por procedimento e margem",
      "Financeiro (receitas e despesas)",
      "Agenda e prontuário de pacientes",
      "Radar de Alertas, Consultoria com plano de ação e Previsão de Caixa",
      "Relatórios por período",
      "Equipe com acesso por funcionário",
    ],
  },
  profissional: {
    nome: "Profissional",
    descricao: "Todos os recursos do Essencial, além de ferramentas para crescer e organizar a operação.",
    recursos: [
      "Tudo do plano Essencial",
      "Marketing de relacionamento: RFM, melhores clientes e funil de leads automatizado",
      "Painel Tributário (Simples Nacional)",
      "Notas Fiscais",
      "Chat com a Ana, assistente de IA da Althea, sobre os dados da clínica",
    ],
  },
};

const en: typeof pt = {
  essencial: {
    nome: "Essential",
    descricao: "For clinics that want to stop guessing whether they are profitable.",
    recursos: [
      "Complete financial dashboard",
      "Real cost and margin per procedure",
      "Finance (revenue and expenses)",
      "Scheduling and patient records",
      "Alert Radar, Consulting with action plans and Cash Forecast",
      "Reports by period",
      "Team access per staff member",
    ],
  },
  profissional: {
    nome: "Professional",
    descricao: "Everything in Essential, plus what helps you grow and organize operations.",
    recursos: [
      "Everything in Essential",
      "Relationship marketing: RFM, best clients and an automated lead pipeline",
      "Tax Panel (Simples Nacional)",
      "Invoices",
      "Chat with Ana, Althea's AI, about your clinic's data",
    ],
  },
};

export const planos = { pt, en };
