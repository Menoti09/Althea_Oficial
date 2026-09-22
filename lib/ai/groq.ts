const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
// llama-3.3-70b-versatile não está disponível pra esta conta/chave (testado
// via GET /openai/v1/models — retorna 404 model_not_found). gpt-oss-120b é
// o melhor modelo de chat de fato liberado nesta conta.
const GROQ_MODEL = "openai/gpt-oss-120b";

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

interface CallGroqChatResult {
  content: string | null;
  error: string | null;
}

/** Chama a Groq em modo texto livre — usada pelo chat de dúvidas. */
export async function callGroqChat(
  messages: ChatMessage[]
): Promise<CallGroqChatResult> {
  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey) {
    console.error("callGroqChat: GROQ_API_KEY não configurada");
    return { content: null, error: "IA não configurada no servidor." };
  }

  let response: Response;
  try {
    response = await fetch(GROQ_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: GROQ_MODEL,
        messages,
        temperature: 0.4,
        max_tokens: 500,
        // gpt-oss é um modelo de raciocínio — sem isso ele gasta o
        // max_tokens todo "pensando" (campo message.reasoning) e o
        // message.content final vem vazio.
        reasoning_effort: "low",
      }),
    });
  } catch (error) {
    console.error("callGroqChat: falha de rede ao chamar a Groq", error);
    return { content: null, error: "Falha ao conectar com a IA." };
  }

  if (!response.ok) {
    const errorBody = await response.text().catch(() => "");
    console.error("callGroqChat: Groq retornou erro", response.status, errorBody);
    return { content: null, error: "A IA não conseguiu responder agora." };
  }

  const payload = await response.json().catch(() => null);
  const content = payload?.choices?.[0]?.message?.content;

  if (typeof content !== "string" || !content.trim()) {
    console.error("callGroqChat: resposta da Groq sem conteúdo esperado", payload);
    return { content: null, error: "Resposta inesperada da IA." };
  }

  return { content: content.trim(), error: null };
}
