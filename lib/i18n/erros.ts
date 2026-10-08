import type { Locale } from "./config";

// Mensagens de erro/validação, indexadas pelo próprio texto em português —
// é o que as server actions e os formulários já usavam. Texto sem tradução
// aqui continua aparecendo em português (nunca some).
const ERROS_EN: Record<string, string> = {
  "Agendamento não encontrado.": "Appointment not found.",
  "As horas de atendimento por mês devem ser maiores que zero.": "Working hours per month must be greater than zero.",
  "Descrição e valor são obrigatórios.": "Description and amount are required.",
  "Forma de pagamento inválida.": "Invalid payment method.",
  "Informe a data do lançamento.": "Enter the entry date.",
  "Informe a data e hora do agendamento.": "Enter the appointment date and time.",
  "Informe o conteúdo do documento.": "Enter the document content.",
  "Informe o nome do convênio.": "Enter the insurer name.",
  "Informe o nome do lead.": "Enter the lead name.",
  "Informe o nome do procedimento.": "Enter the procedure name.",
  "Informe o número de parcelas (mínimo 2).": "Enter the number of installments (minimum 2).",
  "Informe percentuais válidos nas taxas de recebimento.": "Enter valid percentages for payment fees.",
  "Informe um preço de venda válido.": "Enter a valid sale price.",
  "Informe um título.": "Enter a title.",
  "Informe um valor válido.": "Enter a valid amount.",
  "Informe uma descrição.": "Enter a description.",
  "Informe valores válidos.": "Enter valid values.",
  "Já existe um convênio com esse nome.": "An insurer with this name already exists.",
  "Já existe um paciente com esse CPF.": "A patient with this CPF already exists.",
  "Nome é obrigatório.": "Name is required.",
  "Não foi possível atualizar o orçamento. Tente novamente.": "Couldn't update the quote. Please try again.",
  "Não foi possível atualizar o paciente. Tente novamente.": "Couldn't update the patient. Please try again.",
  "Não foi possível atualizar o status. Tente novamente.": "Couldn't update the status. Please try again.",
  "Não foi possível atualizar o tratamento.": "Couldn't update the treatment.",
  "Não foi possível cadastrar o convênio. Tente novamente.": "Couldn't add the insurer. Please try again.",
  "Não foi possível cancelar a nota.": "Couldn't cancel the invoice.",
  "Não foi possível criar o débito. Tente novamente.": "Couldn't create the balance. Please try again.",
  "Não foi possível criar o orçamento. Tente novamente.": "Couldn't create the quote. Please try again.",
  "Não foi possível criar o paciente. Tente novamente.": "Couldn't create the patient. Please try again.",
  "Não foi possível deletar o paciente. Tente novamente.": "Couldn't delete the patient. Please try again.",
  "Não foi possível registrar a nota. Tente novamente.": "Couldn't record the invoice. Please try again.",
  "Não foi possível remover o convênio. Tente novamente.": "Couldn't remove the insurer. Please try again.",
  "Não foi possível remover o documento. Tente novamente.": "Couldn't remove the document. Please try again.",
  "Não foi possível salvar as alterações. Tente novamente.": "Couldn't save your changes. Please try again.",
  "Não foi possível salvar as configurações. Tente novamente.": "Couldn't save the settings. Please try again.",
  "Não foi possível salvar o agendamento. Tente novamente.": "Couldn't save the appointment. Please try again.",
  "Não foi possível salvar o documento. Tente novamente.": "Couldn't save the document. Please try again.",
  "Não foi possível salvar o lançamento. Tente novamente.": "Couldn't save the entry. Please try again.",
  "Não foi possível salvar o lead. Tente novamente.": "Couldn't save the lead. Please try again.",
  "Não foi possível salvar o procedimento. Tente novamente.": "Couldn't save the procedure. Please try again.",
  "Não foi possível salvar o tratamento. Tente novamente.": "Couldn't save the treatment. Please try again.",
  "Não foi possível salvar o valor do orçamento. Tente novamente.": "Couldn't save the quote amount. Please try again.",
  "Não foi possível salvar. Tente novamente.": "Couldn't save. Please try again.",
  "Não foi possível vincular o paciente. Tente novamente.": "Couldn't link the patient. Please try again.",
  "Prazo de recebimento deve ser entre 0 e 365 dias.": "Payment term must be between 0 and 365 days.",
  "Selecione um paciente.": "Select a patient.",
  "Sessão expirada. Faça login novamente.": "Session expired. Please log in again.",
  "Valor inválido.": "Invalid amount.",
  "Selecione um paciente da lista.": "Select a patient from the list.",
  "Informe o horário do agendamento.": "Enter the appointment time.",
  "Preencha título e conteúdo.": "Fill in the title and content.",
  "Informe o nome.": "Enter the name.",
  "Pagamento online ainda não está disponível. Fale com a gente pelo WhatsApp.":
    "Online payment isn't available yet. Talk to us on WhatsApp.",
  "Plano inválido.": "Invalid plan.",
  "Informe um CPF ou CNPJ válido.": "Enter a valid CPF or CNPJ.",
  "Não foi possível iniciar a assinatura. Tente novamente.": "Couldn't start the subscription. Please try again.",
  "Sua assinatura já está ativa e sem cobranças em aberto.": "Your subscription is already active with no open charges.",
  "Assinatura criada, mas a fatura ainda não foi gerada. Tente de novo em instantes.":
    "Subscription created, but the invoice isn't ready yet. Try again in a moment.",
  "Agendamento salvo, mas não foi possível lançar a receita automaticamente. Lance manualmente no Financeiro.":
    "Appointment saved, but the revenue entry couldn't be created automatically. Add it manually in Finance.",
  "Seu perfil não tem acesso a esta ação.": "Your profile doesn't have access to this action.",
  "Só o gestor da clínica pode fazer isso.": "Only the clinic manager can do this.",
  "Informe um e-mail válido.": "Enter a valid email.",
  "Selecione pelo menos um módulo.": "Select at least one module.",
  "Esse e-mail já faz parte da equipe.": "This email is already on the team.",
  "Já existe um convite pendente para esse e-mail.": "There's already a pending invite for this email.",
  "Não foi possível criar o convite. Tente novamente.": "Couldn't create the invite. Please try again.",
  "Não foi possível cancelar o convite. Tente novamente.": "Couldn't cancel the invite. Please try again.",
  "Não foi possível salvar os acessos. Tente novamente.": "Couldn't save the access settings. Please try again.",
  "Não foi possível remover o acesso. Tente novamente.": "Couldn't remove the access. Please try again.",
  "Não foi possível aceitar o convite. Tente novamente.": "Couldn't accept the invite. Please try again.",
  "Convite não encontrado ou já usado.": "Invite not found or already used.",
  "Confirme seu e-mail antes de aceitar o convite.": "Confirm your email before accepting the invite.",
  "Sua conta já faz parte de uma clínica.": "Your account already belongs to a clinic.",
  "Sua conta já tem uma clínica com dados cadastrados. Para entrar na equipe, use outro e-mail.":
    "Your account already has a clinic with data. To join the team, use another email.",
  "A equipe ainda não está disponível nesse banco. Falta rodar a migration 022 no Supabase.":
    "Team management isn't available in this database yet. Migration 022 still needs to run on Supabase.",
  "Aguarde um minuto antes de reenviar o e-mail para esse endereço.":
    "Wait a minute before resending the email to this address.",
  "Os cadastros estão desligados no Supabase. Ative em Authentication → Sign In / Providers.":
    "Sign-ups are turned off in Supabase. Turn them on in Authentication → Sign In / Providers.",
  "Não foi possível enviar o e-mail do convite agora. Tente reenviar em instantes.":
    "Couldn't send the invite email right now. Try resending in a moment.",
  "Não foi possível salvar sua senha. Tente novamente.": "Couldn't save your password. Please try again.",
  "A senha precisa ter pelo menos 6 caracteres.": "The password must be at least 6 characters long.",
};

export function traduzirErro(mensagem: string, locale: Locale): string {
  return locale === "en" ? ERROS_EN[mensagem] ?? mensagem : mensagem;
}
