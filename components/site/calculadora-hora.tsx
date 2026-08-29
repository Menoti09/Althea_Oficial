'use client'

import { useState } from 'react'

const brl = (v: number) =>
  v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2 })

export default function CalculadoraHora() {
  const [custoFixo, setCustoFixo] = useState('24000')
  const [horas, setHoras] = useState('176')

  const custoNum = Number(custoFixo)
  const horasNum = Number(horas)
  const valido = custoNum > 0 && horasNum > 0
  const custoHora = valido ? custoNum / horasNum : 0

  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-6 backdrop-blur sm:p-7">
      <h2 className="text-base font-semibold text-white">
        Quanto custa uma hora da sua cadeira?
      </h2>
      <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
        Antes de material, laboratório e do seu tempo. Só a estrutura correndo.
      </p>

      <div className="mt-5 space-y-4">
        <div>
          <label htmlFor="custo-fixo" className="block text-xs font-medium uppercase tracking-wide text-slate-400">
            Custo fixo por mês
          </label>
          <div className="mt-1.5 flex items-center rounded-lg border border-white/15 bg-[#00253a] focus-within:border-[#2E9E70]">
            <span className="pl-3 text-sm text-slate-400">R$</span>
            <input
              id="custo-fixo"
              type="number"
              inputMode="numeric"
              min={0}
              step={500}
              value={custoFixo}
              onChange={(e) => setCustoFixo(e.target.value)}
              className="w-full bg-transparent px-2 py-2.5 text-lg font-semibold tabular-nums text-white outline-none"
            />
          </div>
          <p className="mt-1.5 text-xs text-slate-400">
            Aluguel, folha com encargos, contador, energia, água, internet e software.
          </p>
        </div>

        <div>
          <label htmlFor="horas-mes" className="block text-xs font-medium uppercase tracking-wide text-slate-400">
            Horas de cadeira por mês
          </label>
          <input
            id="horas-mes"
            type="number"
            inputMode="numeric"
            min={0}
            step={4}
            value={horas}
            onChange={(e) => setHoras(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#00253a] px-3 py-2.5 text-lg font-semibold tabular-nums text-white outline-none focus:border-[#2E9E70]"
          />
          <p className="mt-1.5 text-xs text-slate-400">
            Horas realmente disponíveis para atendimento. Uma cadeira, 8h por dia, 22 dias = 176.
          </p>
        </div>
      </div>

      <div className="mt-6 border-t border-white/10 pt-5" aria-live="polite">
        {valido ? (
          <>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
              Custo por hora de cadeira
            </p>
            <p className="mt-1 text-4xl font-semibold tabular-nums tracking-tight text-[#2E9E70]">
              {brl(custoHora)}
            </p>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              Um procedimento de 1 hora já nasce custando{' '}
              <span className="font-semibold text-white">{brl(custoHora)}</span> antes de você abrir
              a primeira caixa de material. Um de 30 minutos, {brl(custoHora / 2)}. Se esse valor não
              está na sua tabela de preços, ele está saindo do seu lucro.
            </p>
          </>
        ) : (
          <p className="text-sm text-slate-300">
            Preencha os dois campos com valores maiores que zero para ver o custo por hora.
          </p>
        )}
      </div>
    </div>
  )
}