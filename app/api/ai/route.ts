import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { callGroqJSON } from "@/lib/ai/groq";
import type {
  AiApiResponse,
  PrevisaoContextData,
  RadarAlerta,
  RadarContextData,
  ResumoContextData,
} from "@/types/ai-insights";

export const runtime = "edge";

const RADAR_SYSTEM_PROMPT = `Você é um analista financeiro de uma clínica de saúde no Brasil (médica ou odontológica).
Você recebe apenas números agregados por categoria e período — NUNCA dados de pacientes, nomes ou informações identificáveis.
Sua tarefa é comparar os últimos 30 dias com os 30 dias anteriores e apontar até 3 sinais de possível perda financeira ("vazamentos"): categoria de despesa crescendo, receita abaixo do esperado, queda de faturamento, concentração de gasto numa categoria, etc.
Se os dados não mostrarem problema evidente, aponte as observações mais relevantes mesmo assim (podem ser neutras).
Responda SOMENTE com um JSON válido neste formato exato, sem nenhum texto fora do JSON:
{"alertas":[{"titulo":"string curta","descricao":"1-2 frases explicando o alerta","severidade":"alta"|"media"|"baixa"}]}
Sempre exatamente 3 alertas, em português do Brasil, direto, sem jargão contábil (nunca use termos como "DRE", "EBITDA", "fluxo de caixa operacional").`;

const RESUMO_SYSTEM_PROMPT = `Você é um assistente financeiro que explica a situação financeira de uma clínica de saúde no Brasil para o dono da clínica, que não é contador.
Nunca use termos contábeis complexos (DRE, EBITDA, margem operacional, etc.) — explique como se estivesse conversando.
Responda SOMENTE com um JSON válido neste formato exato, sem nenhum texto fora do JSON:
{"resumo":"parágrafo de 3 a 4 linhas em português do Brasil"}`;

const PREVISAO_SYSTEM_PROMPT = `Você é um assistente financeiro de uma clínica de saúde no Brasil.
Você recebe uma projeção de saldo para os próximos 30 dias que JÁ FOI CALCULADA — não é sua tarefa calcular nada, apenas explicar em português simples o que está por trás desse número (receita de consultas já confirmadas, tendência recente de despesas, etc.).
NÃO invente nem recalcule o valor da projeção — use exatamente o número fornecido no campo "saldoProjetado30Dias".
Responda SOMENTE com um JSON válido neste formato exato, sem nenhum texto fora do JSON:
{"explicacao":"parágrafo de até 4 linhas em português do Brasil"}`;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function parseRadarAlertas(content: string): RadarAlerta[] | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    return null;
  }

  if (!isRecord(parsed) || !Array.isArray(parsed.alertas)) return null;

  const alertas = parsed.alertas.filter(
    (item): item is RadarAlerta =>
      isRecord(item) &&
      typeof item.titulo === "string" &&
      typeof item.descricao === "string" &&
      (item.severidade === "alta" ||
        item.severidade === "media" ||
        item.severidade === "baixa")
  );

  return alertas.length > 0 ? alertas.slice(0, 3) : null;
}

function parseResumo(content: string): string | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    return null;
  }

  if (!isRecord(parsed) || typeof parsed.resumo !== "string" || !parsed.resumo.trim()) {
    return null;
  }

  return parsed.resumo.trim();
}

function parseExplicacao(content: string): { explicacao: string } | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    return null;
  }

  if (
    !isRecord(parsed) ||
    typeof parsed.explicacao !== "string" ||
    !parsed.explicacao.trim()
  ) {
    return null;
  }

  return { explicacao: parsed.explicacao.trim() };
}

async function handleRadar(dados: RadarContextData): Promise<AiApiResponse<RadarAlerta[]>> {
  const { content, error } = await callGroqJSON(
    RADAR_SYSTEM_PROMPT,
    JSON.stringify(dados)
  );

  if (error || !content) {
    return { resultado: null, erro: error ?? "Falha ao gerar o radar." };
  }

  const alertas = parseRadarAlertas(content);
  if (!alertas) {
    return { resultado: null, erro: "A IA retornou uma resposta em formato inesperado." };
  }

  return { resultado: alertas, erro: null };
}

async function handleResumo(dados: ResumoContextData): Promise<AiApiResponse<string>> {
  const { content, error } = await callGroqJSON(
    RESUMO_SYSTEM_PROMPT,
    JSON.stringify(dados)
  );

  if (error || !content) {
    return { resultado: null, erro: error ?? "Falha ao gerar o resumo." };
  }

  const resumo = parseResumo(content);
  if (!resumo) {
    return { resultado: null, erro: "A IA retornou uma resposta em formato inesperado." };
  }

  return { resultado: resumo, erro: null };
}

async function handlePrevisao(
  dados: PrevisaoContextData
): Promise<AiApiResponse<{ explicacao: string }>> {
  const { content, error } = await callGroqJSON(
    PREVISAO_SYSTEM_PROMPT,
    JSON.stringify(dados)
  );

  if (error || !content) {
    return { resultado: null, erro: error ?? "Falha ao gerar a previsão." };
  }

  const explicacao = parseExplicacao(content);
  if (!explicacao) {
    return { resultado: null, erro: "A IA retornou uma resposta em formato inesperado." };
  }

  return { resultado: explicacao, erro: null };
}

export async function POST(request: Request) {
  const supabase = createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { resultado: null, erro: "Não autenticado." },
      { status: 401 }
    );
  }

  let body: { tipo?: string; dados?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { resultado: null, erro: "Corpo da requisição inválido." },
      { status: 400 }
    );
  }

  if (!isRecord(body.dados)) {
    return NextResponse.json(
      { resultado: null, erro: "Dados agregados ausentes." },
      { status: 400 }
    );
  }

  switch (body.tipo) {
    case "radar":
      return NextResponse.json(await handleRadar(body.dados as unknown as RadarContextData));
    case "resumo":
      return NextResponse.json(await handleResumo(body.dados as unknown as ResumoContextData));
    case "previsao":
      return NextResponse.json(
        await handlePrevisao(body.dados as unknown as PrevisaoContextData)
      );
    default:
      return NextResponse.json(
        { resultado: null, erro: "Tipo de análise inválido." },
        { status: 400 }
      );
  }
}
