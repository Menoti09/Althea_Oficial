"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Users } from "lucide-react";
import { aceitarConvite } from "@/app/(onboarding)/onboarding/actions";
import { useT } from "@/components/i18n/i18n-provider";
import { rich } from "@/lib/i18n/rich";

export interface ConviteRecebido {
  id: string;
  clinicaNome: string;
}

/** Convites pendentes pro e-mail de quem acabou de entrar: um clique e a
 *  pessoa cai na clínica, só com os módulos que o gestor liberou. */
export function ConvitesPendentes({ convites }: { convites: ConviteRecebido[] }) {
  const t = useT().auth.onboarding;
  const router = useRouter();
  const [aceitando, setAceitando] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleAceitar(convite: ConviteRecebido) {
    setError(null);
    setAceitando(convite.id);
    const result = await aceitarConvite(convite.id);
    if (result.error) {
      setAceitando(null);
      setError(result.error);
      return;
    }
    router.replace("/dashboard");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-3">
      {convites.map((convite) => (
        <div key={convite.id} className="flex flex-col gap-3 rounded-xl border border-green/30 bg-green/[0.07] p-4">
          <div className="flex items-start gap-3">
            <div className="chip-tint tint-green flex h-9 w-9 shrink-0 items-center justify-center rounded-xl">
              <Users className="h-4 w-4" strokeWidth={2.2} />
            </div>
            <div>
              <p className="text-sm font-bold text-ink">{t.conviteTitulo}</p>
              <p className="mt-0.5 text-sm text-neutral-600">{rich(t.conviteTexto(convite.clinicaNome))}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => handleAceitar(convite)}
            disabled={aceitando !== null}
            className="w-full rounded-lg bg-green px-4 py-3 font-medium text-white transition hover:bg-green-dark disabled:opacity-60"
          >
            {aceitando === convite.id ? t.aceitando : t.aceitar}
          </button>
        </div>
      ))}
      {error && (
        <p className="rounded-lg bg-red/10 px-3 py-2 text-sm text-red" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
