import { erro } from "@/lib/i18n/server";

/** As RPCs de equipe (migration 022) devolvem um código na mensagem de erro;
 *  aqui ele vira o texto pro usuário, no idioma dele. */
const MENSAGENS: Record<string, string> = {
  EMAIL_INVALIDO: "Informe um e-mail válido.",
  SEM_MODULOS: "Selecione pelo menos um módulo.",
  EMAIL_JA_NA_EQUIPE: "Esse e-mail já faz parte da equipe.",
  CONVITE_PENDENTE: "Já existe um convite pendente para esse e-mail.",
  SO_GESTOR: "Só o gestor da clínica pode fazer isso.",
  CONVITE_INVALIDO: "Convite não encontrado ou já usado.",
  EMAIL_NAO_CONFIRMADO: "Confirme seu e-mail antes de aceitar o convite.",
  // Antes de JA_TEM_CLINICA: a busca é por trecho da mensagem.
  JA_TEM_CLINICA_COM_DADOS:
    "Sua conta já tem uma clínica com dados cadastrados. Para entrar na equipe, use outro e-mail.",
  JA_TEM_CLINICA: "Sua conta já faz parte de uma clínica.",
  NAO_AUTENTICADO: "Sessão expirada. Faça login novamente.",
};

/** Função ou tabela que não existe: a migration 022 ainda não rodou. */
const MIGRATION_PENDENTE = ["PGRST202", "PGRST205", "42883", "42P01", "42703"];

export function migrationEquipePendente(codigo: string | undefined): boolean {
  return codigo !== undefined && MIGRATION_PENDENTE.includes(codigo);
}

export function mensagemErroEquipe(error: { message: string; code?: string }, padrao: string): string {
  if (migrationEquipePendente(error.code)) {
    return erro("A equipe ainda não está disponível nesse banco. Falta rodar a migration 022 no Supabase.");
  }
  const codigo = Object.keys(MENSAGENS).find((c) => error.message.includes(c));
  if (codigo) return erro(MENSAGENS[codigo]);
  // Erro inesperado: o código do Postgres na tela já diz onde quebrou (o
  // detalhe completo fica no log da Vercel).
  return error.code ? `${erro(padrao)} (${error.code})` : erro(padrao);
}
