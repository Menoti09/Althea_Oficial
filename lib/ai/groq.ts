const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
// llama-3.3-70b-versatile não está disponível pra esta conta/chave (testado
// via GET /openai/v1/models — retorna 404 model_not_found). gpt-oss-120b é
// o melhor modelo de chat de fato liberado nesta conta.
const GROQ_MODEL = "openai/gpt-oss-120b";
// A conta tem limite de tokens por minuto POR MODELO (8 mil/min no plano
// atual). Cada pergunta leva o prompt com os dados da clínica (~3-4 mil
// tokens), então a 3ª pergunta seguida estourava o limite do 120b. O 20b tem
// cota própria e responde enquanto a do 120b recarrega.
const GROQ_MODEL_RESERVA = "openai/gpt-oss-20b";
const ESPERA_PADRAO_SEGUNDOS = 30;

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface CallGroqChatResult {
  content: string | null;
  error: string | null;
  /** Preenchido quando os dois modelos estão no limite por minuto: em quantos segundos a Groq volta a aceitar. */
  tenteEmSegundos: number | null;
}

type Tentativa =
  | { tipo: "ok"; content: string }
  | { tipo: "limite"; segundos: number }
  | { tipo: "erro"; error: string };

function segundosDoRetryAfter(valor: string | null): number {
  const segundos = Math.ceil(Number(valor));
  return Number.isFinite(segundos) && segundos > 0 ? segundos : ESPERA_PADRAO_SEGUNDOS;
}

async function chamarModelo(model: string, messages: ChatMessage[], apiKey: string): Promise<Tentativa> {
  let response: Response;
  try {
    response = await fetch(GROQ_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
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
    console.error("callGroqChat: falha de rede ao chamar a Groq", model, error);
    return { tipo: "erro", error: "Falha ao conectar com a IA." };
  }

  if (response.status === 429) {
    console.warn("callGroqChat: limite da Groq atingido", model, response.headers.get("retry-after"));
    return { tipo: "limite", segundos: segundosDoRetryAfter(response.headers.get("retry-after")) };
  }

  if (!response.ok) {
    const errorBody = await response.text().catch(() => "");
    console.error("callGroqChat: Groq retornou erro", model, response.status, errorBody);
    return { tipo: "erro", error: "A IA não conseguiu responder agora." };
  }

  const payload = await response.json().catch(() => null);
  const content = payload?.choices?.[0]?.message?.content;

  if (typeof content !== "string" || !content.trim()) {
    console.error("callGroqChat: resposta da Groq sem conteúdo esperado", model, payload);
    return { tipo: "erro", error: "Resposta inesperada da IA." };
  }

  return { tipo: "ok", content: content.trim() };
}

/** Chama a Groq em modo texto livre — usada pelo chat da Ana. */
export async function callGroqChat(
  messages: ChatMessage[]
): Promise<CallGroqChatResult> {
  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey) {
    console.error("callGroqChat: GROQ_API_KEY não configurada");
    return { content: null, error: "IA não configurada no servidor.", tenteEmSegundos: null };
  }

  const principal = await chamarModelo(GROQ_MODEL, messages, apiKey);
  if (principal.tipo === "ok") return { content: principal.content, error: null, tenteEmSegundos: null };
  if (principal.tipo === "erro") return { content: null, error: principal.error, tenteEmSegundos: null };

  const reserva = await chamarModelo(GROQ_MODEL_RESERVA, messages, apiKey);
  if (reserva.tipo === "ok") return { content: reserva.content, error: null, tenteEmSegundos: null };

  // Vale a cota que libera primeiro. Se a reserva falhou por outro motivo
  // (ex.: modelo indisponível na conta), o que manda é o limite do principal.
  const segundos =
    reserva.tipo === "limite" ? Math.min(principal.segundos, reserva.segundos) : principal.segundos;
  return { content: null, error: "Limite de perguntas por minuto atingido.", tenteEmSegundos: segundos };
}
