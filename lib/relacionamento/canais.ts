import { LEAD_ORIGEM_OPTIONS } from "../crm/config";
import type { LeadOrigem, LeadStatus } from "../../types/lead";

/** De onde vêm os pacientes: leads e conversão por canal de origem. É o que
 *  diz onde vale investir (indicação que converte muito merece programa de
 *  indicação; Instagram com muito lead e pouca conversão pede outro roteiro). */

export interface LeadCanal {
  origem: LeadOrigem;
  status: LeadStatus;
  valorEstimado: number | null;
}

export interface ResumoCanal {
  origem: LeadOrigem;
  leads: number;
  convertidos: number;
  /** % de leads convertidos. null sem leads. */
  taxaConversao: number | null;
  /** Valor estimado somado dos leads convertidos. */
  valorConvertido: number;
}

/** Um resumo por canal com pelo menos um lead, do que mais converte pro que
 *  menos (desempate: mais leads). */
export function resumoPorCanal(leads: LeadCanal[]): ResumoCanal[] {
  return LEAD_ORIGEM_OPTIONS.map((origem) => {
    const doCanal = leads.filter((lead) => lead.origem === origem);
    const convertidos = doCanal.filter((lead) => lead.status === "convertido");
    return {
      origem,
      leads: doCanal.length,
      convertidos: convertidos.length,
      taxaConversao: doCanal.length > 0 ? (convertidos.length / doCanal.length) * 100 : null,
      valorConvertido: convertidos.reduce((soma, lead) => soma + (lead.valorEstimado ?? 0), 0),
    };
  })
    .filter((canal) => canal.leads > 0)
    .sort((a, b) => b.convertidos - a.convertidos || b.leads - a.leads);
}
