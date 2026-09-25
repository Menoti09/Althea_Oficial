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
    descricao: "Pra clínica que quer parar de adivinhar se tá lucrando.",
    recursos: [
      "Dashboard financeiro completo",
      "Custo real por procedimento e margem",
      "Financeiro (receitas e despesas)",
      "Agenda e prontuário de pacientes",
      "Radar de Alertas e Previsão de Caixa (Motor de Regras)",
      "Relatórios por período",
    ],
  },
  profissional: {
    nome: "Profissional",
    descricao: "Tudo do Essencial, mais o que ajuda a crescer e organizar a operação.",
    recursos: [
      "Tudo do plano Essencial",
      "CRM com automação (leads viram pacientes sozinhos)",
      "Painel Tributário (Simples Nacional)",
      "Notas Fiscais (registro interno)",
      "Chat com IA sobre os dados da clínica",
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
      "Alert Radar and Cash Forecast (Rules Engine)",
      "Reports by period",
    ],
  },
  profissional: {
    nome: "Professional",
    descricao: "Everything in Essential, plus what helps you grow and organize operations.",
    recursos: [
      "Everything in Essential",
      "CRM with automation (leads turn into patients on their own)",
      "Tax Panel (Simples Nacional)",
      "Invoices (internal log)",
      "AI chat about your clinic's data",
    ],
  },
};

export const planos = { pt, en };
