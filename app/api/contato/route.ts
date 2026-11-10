import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Endpoint público (sem auth) para o formulário de captação da landing —
// visitante anônimo ainda não tem clinica_id, então isso não passa por
// getClinicaId() nem pela tabela `leads` (essa é escopada por clínica já
// cliente). Ver supabase/migrations/014_contatos_site.sql.
//
// Por ser público, valida formato e tamanho aqui. Limite de requisições por IP
// e captcha ficam na borda (Vercel Firewall / Turnstile), não neste arquivo.

interface ContatoPayload {
  nome?: unknown;
  email?: unknown;
  whatsapp?: unknown;
  clinica?: unknown;
}

const MAX_CORPO_BYTES = 4 * 1024;
const LIMITES = { nome: 120, email: 254, whatsapp: 30, clinica: 160 } as const;
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
// Telefone brasileiro com máscara, DDI ou espaços: 10 a 15 dígitos no total.
const WHATSAPP_RE = /^[0-9+()\-.\s]+$/;

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function dentroDoLimite(valor: string, max: number): boolean {
  return valor.trim().length <= max;
}

export async function POST(request: Request) {
  const tamanho = Number(request.headers.get("content-length") ?? 0);
  if (tamanho > MAX_CORPO_BYTES) {
    return NextResponse.json({ erro: "Corpo da requisição grande demais." }, { status: 413 });
  }

  let body: ContatoPayload;
  try {
    const texto = await request.text();
    if (texto.length > MAX_CORPO_BYTES) {
      return NextResponse.json({ erro: "Corpo da requisição grande demais." }, { status: 413 });
    }
    body = JSON.parse(texto);
  } catch {
    return NextResponse.json({ erro: "Corpo da requisição inválido." }, { status: 400 });
  }

  if (typeof body !== "object" || body === null) {
    return NextResponse.json({ erro: "Corpo da requisição inválido." }, { status: 400 });
  }

  const { nome, email, whatsapp, clinica } = body;

  if (
    !isNonEmptyString(nome) ||
    !isNonEmptyString(email) ||
    !isNonEmptyString(whatsapp) ||
    !isNonEmptyString(clinica)
  ) {
    return NextResponse.json(
      { erro: "Preencha nome, e-mail, WhatsApp e nome da clínica." },
      { status: 400 }
    );
  }

  if (
    !dentroDoLimite(nome, LIMITES.nome) ||
    !dentroDoLimite(email, LIMITES.email) ||
    !dentroDoLimite(whatsapp, LIMITES.whatsapp) ||
    !dentroDoLimite(clinica, LIMITES.clinica)
  ) {
    return NextResponse.json({ erro: "Algum campo passou do tamanho permitido." }, { status: 400 });
  }

  if (!EMAIL_RE.test(email.trim())) {
    return NextResponse.json({ erro: "Informe um e-mail válido." }, { status: 400 });
  }

  const digitos = whatsapp.replace(/\D/g, "").length;
  if (!WHATSAPP_RE.test(whatsapp.trim()) || digitos < 10 || digitos > 15) {
    return NextResponse.json({ erro: "Informe um WhatsApp válido, com DDD." }, { status: 400 });
  }

  const supabase = createClient();
  const { error } = await supabase.from("contatos_site").insert({
    nome: nome.trim(),
    email: email.trim().toLowerCase(),
    whatsapp: whatsapp.trim(),
    clinica: clinica.trim(),
    origem: "landing",
  });

  if (error) {
    console.error("POST /api/contato: falha ao inserir em contatos_site", error);
    return NextResponse.json(
      { erro: "Não foi possível registrar seu contato agora. Tente pelo WhatsApp." },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true });
}
