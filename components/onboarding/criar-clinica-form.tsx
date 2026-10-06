"use client";

import { useFormState, useFormStatus } from "react-dom";
import { criarClinica, type OnboardingState } from "@/app/(onboarding)/onboarding/actions";
import { useT } from "@/components/i18n/i18n-provider";

const initialState: OnboardingState = { error: null };

function SubmitButton() {
  const { pending } = useFormStatus();
  const t = useT().auth.onboarding;
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full rounded-lg bg-green px-4 py-3 font-medium text-white transition hover:bg-green-dark disabled:opacity-60"
    >
      {pending ? t.criando : t.continuar}
    </button>
  );
}

/** autoFocus no nome só quando o formulário é a única coisa da tela (com
 *  convite pendente em cima, o foco ficaria no lugar errado). */
export function CriarClinicaForm({ autoFocus = false }: { autoFocus?: boolean }) {
  const [state, formAction] = useFormState(criarClinica, initialState);
  const t = useT().auth.onboarding;

  return (
    <form action={formAction} className="mt-8 space-y-5">
      <div>
        <label htmlFor="especialidade" className="block text-sm font-medium text-ink">
          {t.area}
        </label>
        <select
          id="especialidade"
          name="especialidade"
          required
          defaultValue=""
          className="mt-1.5 w-full rounded-lg border border-neutral-300 bg-card px-3 py-2.5 text-ink outline-none focus:border-green focus:ring-1 focus:ring-green"
        >
          <option value="" disabled>
            {t.selecione}
          </option>
          {(Object.keys(t.areas) as (keyof typeof t.areas)[]).map((area) => (
            <option key={area} value={area}>
              {t.areas[area]}
            </option>
          ))}
        </select>
        <p className="mt-1.5 text-xs text-neutral-500">
          {t.areaAjuda}
        </p>
      </div>

      <div>
        <label htmlFor="nome" className="block text-sm font-medium text-ink">
          {t.nome}
        </label>
        <input
          id="nome"
          name="nome"
          type="text"
          required
          maxLength={120}
          autoFocus={autoFocus}
          placeholder={t.nomePh}
          className="mt-1.5 w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-ink outline-none focus:border-green focus:ring-1 focus:ring-green"
        />
      </div>

      <div>
        <label htmlFor="regime" className="block text-sm font-medium text-ink">
          {t.regime}
        </label>
        <select
          id="regime"
          name="regime"
          required
          defaultValue=""
          className="mt-1.5 w-full rounded-lg border border-neutral-300 bg-card px-3 py-2.5 text-ink outline-none focus:border-green focus:ring-1 focus:ring-green"
        >
          <option value="" disabled>
            {t.selecione}
          </option>
          <option value="simples_nacional">Simples Nacional</option>
          <option value="lucro_presumido">Lucro Presumido</option>
        </select>
        <p className="mt-1.5 text-xs text-neutral-500">
          {t.regimeAjuda}
        </p>
      </div>

      {state.error && (
        <p className="rounded-lg bg-red/10 px-3 py-2 text-sm text-red">
          {state.error}
        </p>
      )}

      <SubmitButton />
    </form>
  );
}
