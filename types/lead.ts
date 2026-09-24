export type LeadOrigem = "indicacao" | "instagram" | "google" | "outro";

export type LeadStatus =
  | "contato_feito"
  | "interesse_confirmado"
  | "proposta_enviada"
  | "convertido";

export interface Lead {
  id: string;
  nome: string;
  telefone: string | null;
  email: string | null;
  origem: LeadOrigem;
  status: LeadStatus;
  observacoes: string | null;
  createdAt: string;
  valorEstimado: number | null;
  pacienteId: string | null;
}
