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
    precoMensal: 239,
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
  {
    id: "profissional",
    nome: "Profissional",
    precoMensal: 349,
    descricao: "Tudo do Essencial, mais o que ajuda a crescer e organizar a operação.",
    recursos: [
      "Tudo do plano Essencial",
      "CRM com automação (leads viram pacientes sozinhos)",
      "Painel Tributário (Simples Nacional)",
      "Notas Fiscais (registro interno)",
      "Chat com IA sobre os dados da clínica",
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
