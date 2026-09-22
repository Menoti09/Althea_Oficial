import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Endpoint público (sem auth) para o formulário de captação da landing —
// visitante anônimo ainda não tem clinica_id, então isso não passa por
// getClinicaId() nem pela tabela `leads` (essa é escopada por clínica já
// cliente). Ver supabase/migrations/014_contatos_site.sql.

interface ContatoPayload {
  nome?: unknown;
  email?: unknown;
  whatsapp?: unknown;
  clinica?: unknown;
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

export async function POST(request: Request) {
  let body: ContatoPayload;
  try {
    body = await request.json();
  } catch {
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

  const supabase = createClient();
  const { error } = await supabase.from("contatos_site").insert({
    nome: nome.trim(),
    email: email.trim(),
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
