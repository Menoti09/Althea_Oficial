import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { callGroqChat } from "./groq";

const MENSAGENS = [{ role: "user" as const, content: "Quanto lucrei esse mês?" }];

function ok(texto: string): Response {
  return new Response(JSON.stringify({ choices: [{ message: { content: texto } }] }), { status: 200 });
}

function limite(retryAfter?: string): Response {
  return new Response("rate_limit_exceeded", {
    status: 429,
    headers: retryAfter ? { "retry-after": retryAfter } : {},
  });
}

const fetchMock = vi.fn();

function modelosChamados(): string[] {
  return fetchMock.mock.calls.map(([, init]) => JSON.parse(String((init as RequestInit).body)).model);
}

describe("callGroqChat", () => {
  beforeEach(() => {
    vi.stubEnv("GROQ_API_KEY", "chave-de-teste");
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  afterEach(() => {
    fetchMock.mockReset();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("modelo principal responde: usa só ele", async () => {
    fetchMock.mockResolvedValueOnce(ok("Você lucrou R$ 27.316,00."));

    const resultado = await callGroqChat(MENSAGENS);

    expect(resultado).toEqual({ content: "Você lucrou R$ 27.316,00.", error: null, tenteEmSegundos: null });
    expect(modelosChamados()).toEqual(["openai/gpt-oss-120b"]);
  });

  it("principal no limite por minuto: o reserva responde", async () => {
    fetchMock.mockResolvedValueOnce(limite("12")).mockResolvedValueOnce(ok("Resposta do reserva."));

    const resultado = await callGroqChat(MENSAGENS);

    expect(resultado).toEqual({ content: "Resposta do reserva.", error: null, tenteEmSegundos: null });
    expect(modelosChamados()).toEqual(["openai/gpt-oss-120b", "openai/gpt-oss-20b"]);
  });

  it("os dois no limite: devolve a espera da cota que libera primeiro", async () => {
    fetchMock.mockResolvedValueOnce(limite("12")).mockResolvedValueOnce(limite("7"));

    const resultado = await callGroqChat(MENSAGENS);

    expect(resultado.content).toBeNull();
    expect(resultado.tenteEmSegundos).toBe(7);
  });

  it("reserva indisponível na conta: vale a espera do principal", async () => {
    fetchMock
      .mockResolvedValueOnce(limite("15"))
      .mockResolvedValueOnce(new Response("model_not_found", { status: 404 }));

    const resultado = await callGroqChat(MENSAGENS);

    expect(resultado.content).toBeNull();
    expect(resultado.tenteEmSegundos).toBe(15);
  });

  it("limite sem retry-after: espera padrão de 30 segundos", async () => {
    fetchMock.mockResolvedValueOnce(limite()).mockResolvedValueOnce(limite());

    expect((await callGroqChat(MENSAGENS)).tenteEmSegundos).toBe(30);
  });

  it("erro que não é limite: não tenta o reserva e não pede espera", async () => {
    fetchMock.mockResolvedValueOnce(new Response("erro interno", { status: 500 }));

    const resultado = await callGroqChat(MENSAGENS);

    expect(resultado).toEqual({ content: null, error: "A IA não conseguiu responder agora.", tenteEmSegundos: null });
    expect(modelosChamados()).toEqual(["openai/gpt-oss-120b"]);
  });
});
