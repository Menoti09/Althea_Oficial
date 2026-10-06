import { somenteDigitos, telefoneValido } from "../documento";

/** Link de conversa no WhatsApp pra um celular brasileiro (com DDD, com ou
 *  sem o +55). Fixo ou número inválido não tem WhatsApp: null. */
export function linkWhatsApp(telefone: string | null): string | null {
  if (!telefone) return null;
  let digitos = somenteDigitos(telefone);
  if (digitos.length === 13 && digitos.startsWith("55")) digitos = digitos.slice(2);
  if (digitos.length !== 11 || !telefoneValido(digitos)) return null;
  return `https://wa.me/55${digitos}`;
}
