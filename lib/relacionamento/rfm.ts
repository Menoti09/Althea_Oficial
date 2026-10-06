/**
 * RFM (Recência, Frequência, Valor) dos pacientes, a partir dos atendimentos
 * realizados. Cada dimensão vira uma nota de 1 a 5 relativa à própria
 * clínica (posição do paciente entre os demais) — assim a régua se ajusta
 * sozinha à especialidade: 2 visitas/ano é muito pra um dentista e pouco pra
 * um psicólogo. As notas definem o segmento, e o segmento, a ação.
 */

export const MESES_JANELA_RFM = 12;
export const DIAS_ATIVO = 90;

export type SegmentoRfm = "campeoes" | "fieis" | "potenciais" | "novos" | "atencao" | "emRisco" | "hibernando";

/** Ordem de exibição: do melhor relacionamento pro que mais precisa de ação. */
export const SEGMENTOS_RFM: readonly SegmentoRfm[] = [
  "campeoes",
  "fieis",
  "potenciais",
  "novos",
  "atencao",
  "emRisco",
  "hibernando",
];

export interface AtendimentoRfm {
  pacienteId: string;
  /** Timestamp ISO do atendimento. */
  dataHora: string;
  /** Valor cobrado; null conta a visita mas não soma valor. */
  valor: number | null;
}

export interface PacienteRfm {
  pacienteId: string;
  ultimaVisita: string;
  diasDesdeUltima: number;
  visitas: number;
  valor: number;
  r: number;
  f: number;
  m: number;
  pontuacao: number;
  segmento: SegmentoRfm;
}

export interface ResumoSegmento {
  segmento: SegmentoRfm;
  pacientes: number;
  valor: number;
}

export interface ResultadoRfm {
  pacientes: PacienteRfm[];
  segmentos: ResumoSegmento[];
  /** Com pelo menos uma visita nos últimos DIAS_ATIVO dias. */
  ativos: number;
  /** % dos pacientes atendidos na janela que voltaram (2+ visitas). null sem pacientes. */
  taxaRetorno: number | null;
  /** Valor médio por atendimento com valor. null sem atendimento com valor. */
  ticketMedio: number | null;
  /** Os melhores pela nota RFM (desempate: valor, visitas). */
  melhores: PacienteRfm[];
  /** Os de menor engajamento (nota mais baixa; desempate: mais tempo sem vir). */
  menores: PacienteRfm[];
}

const MS_DIA = 24 * 60 * 60 * 1000;

/** Nota de 1 a 5 pela posição de cada valor entre todos (empate = mesma
 *  nota, pela posição média). Com um único paciente não há com quem
 *  comparar: nota 3. */
export function notasPorPosicao(valores: number[], maiorMelhor: boolean): number[] {
  const n = valores.length;
  if (n === 1) return [3];
  return valores.map((valor) => {
    let menores = 0;
    let iguais = 0;
    for (const outro of valores) {
      if (outro === valor) iguais++;
      else if (maiorMelhor ? outro < valor : outro > valor) menores++;
    }
    const posicao = (menores + (iguais - 1) / 2) / (n - 1);
    return 1 + Math.round(posicao * 4);
  });
}

export function segmentoDe(r: number, f: number, m: number): SegmentoRfm {
  if (r >= 4 && f >= 4 && m >= 4) return "campeoes";
  if (f >= 4 && r >= 3) return "fieis";
  // Sumiu: se era frequente ou valioso, é risco de perder; se não, hiberna.
  if (r <= 2) return f >= 3 || m >= 4 ? "emRisco" : "hibernando";
  if (r >= 4) return f >= 3 ? "potenciais" : "novos";
  return "atencao";
}

export function calcularRfm(atendimentos: AtendimentoRfm[], agora: Date = new Date(), tamanhoLista = 10): ResultadoRfm {
  const porPaciente = new Map<string, { ultima: number; visitas: number; valor: number }>();
  let somaValores = 0;
  let atendimentosComValor = 0;

  for (const { pacienteId, dataHora, valor } of atendimentos) {
    const instante = new Date(dataHora).getTime();
    if (!Number.isFinite(instante)) continue;
    const atual = porPaciente.get(pacienteId) ?? { ultima: instante, visitas: 0, valor: 0 };
    atual.ultima = Math.max(atual.ultima, instante);
    atual.visitas += 1;
    if (valor !== null && Number.isFinite(valor)) {
      atual.valor += valor;
      somaValores += valor;
      atendimentosComValor += 1;
    }
    porPaciente.set(pacienteId, atual);
  }

  const ids = Array.from(porPaciente.keys());
  const dados = ids.map((id) => porPaciente.get(id)!);
  const dias = dados.map((d) => Math.max(0, Math.floor((agora.getTime() - d.ultima) / MS_DIA)));
  const notasR = notasPorPosicao(dias, false);
  const notasF = notasPorPosicao(
    dados.map((d) => d.visitas),
    true
  );
  const notasM = notasPorPosicao(
    dados.map((d) => d.valor),
    true
  );

  const pacientes: PacienteRfm[] = ids.map((pacienteId, i) => ({
    pacienteId,
    ultimaVisita: new Date(dados[i].ultima).toISOString(),
    diasDesdeUltima: dias[i],
    visitas: dados[i].visitas,
    valor: dados[i].valor,
    r: notasR[i],
    f: notasF[i],
    m: notasM[i],
    pontuacao: notasR[i] + notasF[i] + notasM[i],
    segmento: segmentoDe(notasR[i], notasF[i], notasM[i]),
  }));

  const segmentos = SEGMENTOS_RFM.map((segmento) => {
    const doSegmento = pacientes.filter((p) => p.segmento === segmento);
    return { segmento, pacientes: doSegmento.length, valor: doSegmento.reduce((soma, p) => soma + p.valor, 0) };
  });

  const melhores = [...pacientes]
    .sort((a, b) => b.pontuacao - a.pontuacao || b.valor - a.valor || b.visitas - a.visitas)
    .slice(0, tamanhoLista);
  const idsMelhores = new Set(melhores.map((p) => p.pacienteId));
  // Base pequena: quem já está entre os melhores não aparece de novo nos menores.
  const menores = [...pacientes]
    .filter((p) => !idsMelhores.has(p.pacienteId))
    .sort((a, b) => a.pontuacao - b.pontuacao || b.diasDesdeUltima - a.diasDesdeUltima || a.valor - b.valor)
    .slice(0, tamanhoLista);

  return {
    pacientes,
    segmentos,
    ativos: pacientes.filter((p) => p.diasDesdeUltima <= DIAS_ATIVO).length,
    taxaRetorno: pacientes.length > 0 ? (pacientes.filter((p) => p.visitas >= 2).length / pacientes.length) * 100 : null,
    ticketMedio: atendimentosComValor > 0 ? somaValores / atendimentosComValor : null,
    melhores,
    menores,
  };
}
