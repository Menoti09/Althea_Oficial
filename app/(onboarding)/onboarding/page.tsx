"use client";

import { useFormState, useFormStatus } from "react-dom";
import { criarClinica, type OnboardingState } from "./actions";

const initialState: OnboardingState = { error: null };

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full rounded-lg bg-[#2E9E70] px-4 py-3 font-medium text-white transition hover:bg-[#268560] disabled:opacity-60"
    >
      {pending ? "Criando..." : "Continuar"}
    </button>
  );
}

export default function OnboardingPage() {
  const [state, formAction] = useFormState(criarClinica, initialState);

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-semibold text-[#003049]">
          Vamos configurar sua clínica
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Só precisamos de duas informações para começar.
        </p>

        <form action={formAction} className="mt-8 space-y-5">
          <div>
            <label htmlFor="especialidade" className="block text-sm font-medium text-slate-700">
              Área de atuação
            </label>
            <select
              id="especialidade"
              name="especialidade"
              required
              defaultValue=""
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-slate-900 outline-none focus:border-[#2E9E70] focus:ring-1 focus:ring-[#2E9E70]"
            >
              <option value="" disabled>
                Selecione
              </option>
              <option value="odontologia">Odontológica</option>
              <option value="medicina">Médica</option>
              <option value="psicologia">Psicológica</option>
              <option value="fisioterapia">Fisioterapêutica</option>
              <option value="multiprofissional">Multiprofissional (mais de uma área)</option>
            </select>
            <p className="mt-1.5 text-xs text-slate-500">
              Define quais campos aparecem depois — ex.: número do dente no
              tratamento só existe pra clínica odontológica.
            </p>
          </div>

          <div>
            <label htmlFor="nome" className="block text-sm font-medium text-slate-700">
              Nome da clínica
            </label>
            <input
              id="nome"
              name="nome"
              type="text"
              required
              maxLength={120}
              autoFocus
              placeholder="Clínica Sorriso"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-slate-900 outline-none focus:border-[#2E9E70] focus:ring-1 focus:ring-[#2E9E70]"
            />
          </div>

          <div>
            <label htmlFor="regime" className="block text-sm font-medium text-slate-700">
              Regime tributário
            </label>
            <select
              id="regime"
              name="regime"
              required
              defaultValue=""
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-slate-900 outline-none focus:border-[#2E9E70] focus:ring-1 focus:ring-[#2E9E70]"
            >
              <option value="" disabled>
                Selecione
              </option>
              <option value="simples_nacional">Simples Nacional</option>
              <option value="lucro_presumido">Lucro Presumido</option>
            </select>
            <p className="mt-1.5 text-xs text-slate-500">
              Usamos isso para calcular a carga tributária nos seus relatórios.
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
