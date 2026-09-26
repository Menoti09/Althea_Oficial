import { getAssinaturaStatus, getAuthUser, type PlanoEscolhido } from "@/lib/auth/get-clinica";

/** O que o site público precisa saber de quem já tem conta, pra não oferecer
 *  "comece grátis" pra quem já está no teste (ou já assina). */
export interface ContaResumo {
  /** logado mas ainda sem clínica criada (parou no onboarding) */
  semClinica: boolean;
  emTrial: boolean;
  diasRestantes: number | null;
  /** plano pago ativo (fora do trial) */
  planoAtivo: PlanoEscolhido | null;
}

export async function getContaResumo(): Promise<ContaResumo | null> {
  const user = await getAuthUser();
  if (!user) return null;

  try {
    const status = await getAssinaturaStatus();
    const diasRestantes = status.trialTerminaEm
      ? Math.max(0, Math.ceil((new Date(status.trialTerminaEm).getTime() - Date.now()) / 86_400_000))
      : null;
    return {
      semClinica: false,
      emTrial: status.emTrial && status.statusAssinatura !== "ativa",
      diasRestantes,
      planoAtivo:
        status.statusAssinatura === "ativa"
          ? status.planoEscolhido ?? status.planoEfetivo
          : !status.emTrial && status.acessoLiberado
            ? status.planoEfetivo
            : null,
    };
  } catch {
    return { semClinica: true, emTrial: false, diasRestantes: null, planoAtivo: null };
  }
}
