export interface PlanoInfo {
  id: "essencial" | "profissional";
  nome: string;
  precoMensal: number;
  descricao: string;
  recursos: string[];
}

/**
 * Definição única dos planos pagos, reaproveitada na landing (/planos), no
 * paywall pós-trial (/assinar) e nas telas de upsell dos módulos travados.
 * Sem processador de pagamento integrado ainda — "assinar" abre WhatsApp
 * pra fechar manualmente (decisão explícita, ver CLAUDE.md).
 */
export const PLANOS: PlanoInfo[] = [
  {
    id: "essencial",
    nome: "Essencial",
    precoMensal: 249,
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
  {
    id: "profissional",
    nome: "Profissional",
    precoMensal: 349,
    descricao: "Todos os recursos do Essencial, além de ferramentas para crescer e organizar a operação.",
    recursos: [
      "Tudo do plano Essencial",
      "Marketing de relacionamento: RFM, melhores clientes e funil de leads automatizado",
      "Painel Tributário (Simples Nacional)",
      "Notas Fiscais",
      "Chat com a Ana, assistente de IA da Althea, sobre os dados da clínica",
    ],
  },
];

export const WHATSAPP_VENDAS = "https://wa.me/5511943432082";

export function linkAssinarWhatsApp(planoNome: string): string {
  const mensagem = encodeURIComponent(
    `Olá! Quero assinar o plano ${planoNome} da Althea.`
  );
  return `${WHATSAPP_VENDAS}?text=${mensagem}`;
}
