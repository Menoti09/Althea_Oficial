const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_MODEL = "llama-3.3-70b-versatile";

interface CallGroqJSONResult {
  content: string | null;
  error: string | null;
}

/**
 * Chama a Groq em modo JSON (response_format: json_object) e retorna o
 * conteúdo bruto (string JSON) pra quem chamou validar/parsear — essa função
 * não conhece o schema esperado de cada análise, só fala com a API.
 */
export async function callGroqJSON(
  systemPrompt: string,
  userPrompt: string
): Promise<CallGroqJSONResult> {
  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey) {
    console.error("callGroqJSON: GROQ_API_KEY não configurada");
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
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        response_format: { type: "json_object" },
        temperature: 0.4,
        max_tokens: 700,
      }),
    });
  } catch (error) {
    console.error("callGroqJSON: falha de rede ao chamar a Groq", error);
    return { content: null, error: "Falha ao conectar com a IA." };
  }

  if (!response.ok) {
    const errorBody = await response.text().catch(() => "");
    console.error("callGroqJSON: Groq retornou erro", response.status, errorBody);
    return { content: null, error: "A IA não conseguiu processar essa análise agora." };
  }

  const payload = await response.json().catch(() => null);
  const content = payload?.choices?.[0]?.message?.content;

  if (typeof content !== "string") {
    console.error("callGroqJSON: resposta da Groq sem conteúdo esperado", payload);
    return { content: null, error: "Resposta inesperada da IA." };
  }

  return { content, error: null };
}
