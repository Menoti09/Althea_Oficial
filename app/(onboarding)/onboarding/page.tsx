"use client";

import { useFormState, useFormStatus } from "react-dom";
import { criarClinica, type OnboardingState } from "./actions";
import { useT } from "@/components/i18n/i18n-provider";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";

const initialState: OnboardingState = { error: null };

function SubmitButton() {
  const { pending } = useFormStatus();
  const t = useT().auth.onboarding;
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full rounded-lg bg-[#2E9E70] px-4 py-3 font-medium text-white transition hover:bg-[#268560] disabled:opacity-60"
    >
      {pending ? t.criando : t.continuar}
    </button>
  );
}

export default function OnboardingPage() {
  const [state, formAction] = useFormState(criarClinica, initialState);
  const t = useT().auth.onboarding;

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="fixed right-4 top-4">
        <LanguageSwitcher />
      </div>
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-semibold text-[#003049]">
          {t.titulo}
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          {t.subtitulo}
        </p>

        <form action={formAction} className="mt-8 space-y-5">
          <div>
            <label htmlFor="especialidade" className="block text-sm font-medium text-slate-700">
              {t.area}
            </label>
            <select
              id="especialidade"
              name="especialidade"
              required
              defaultValue=""
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-slate-900 outline-none focus:border-[#2E9E70] focus:ring-1 focus:ring-[#2E9E70]"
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
            <p className="mt-1.5 text-xs text-slate-500">
              {t.areaAjuda}
            </p>
          </div>

          <div>
            <label htmlFor="nome" className="block text-sm font-medium text-slate-700">
              {t.nome}
            </label>
            <input
              id="nome"
              name="nome"
              type="text"
              required
              maxLength={120}
              autoFocus
              placeholder={t.nomePh}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-slate-900 outline-none focus:border-[#2E9E70] focus:ring-1 focus:ring-[#2E9E70]"
            />
          </div>

          <div>
            <label htmlFor="regime" className="block text-sm font-medium text-slate-700">
              {t.regime}
            </label>
            <select
              id="regime"
              name="regime"
              required
              defaultValue=""
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-slate-900 outline-none focus:border-[#2E9E70] focus:ring-1 focus:ring-[#2E9E70]"
            >
              <option value="" disabled>
                {t.selecione}
              </option>
              <option value="simples_nacional">Simples Nacional</option>
              <option value="lucro_presumido">Lucro Presumido</option>
            </select>
            <p className="mt-1.5 text-xs text-slate-500">
              {t.regimeAjuda}
            </p>
          </div>

          {state.error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {state.error}
            </p>
          )}

          <SubmitButton />
        </form>
      </div>
    </main>
  );
}
