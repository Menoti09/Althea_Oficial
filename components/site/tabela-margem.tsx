'use client'

import { useState } from 'react'

type Proc = {
  nome: string
  preco: number
  margemSemOverhead: number
  margemComOverhead: number
}

const PROCEDIMENTOS: Proc[] = [
  { nome: 'Implante Unitário', preco: 3500, margemSemOverhead: 51.1, margemComOverhead: 43.4 },
  { nome: 'Extração Simples', preco: 350, margemSemOverhead: 61.4, margemComOverhead: 32.2 },
  { nome: 'Clareamento a Laser', preco: 800, margemSemOverhead: 55.0, margemComOverhead: 29.4 },
  { nome: 'Tratamento de Canal', preco: 950, margemSemOverhead: 54.7, margemComOverhead: 26.0 },
  { nome: 'Consulta de Avaliação', preco: 150, margemSemOverhead: 52.0, margemComOverhead: 6.5 },
  { nome: 'Limpeza / Profilaxia', preco: 220, margemSemOverhead: 46.4, margemComOverhead: -0.1 },
  { nome: 'Restauração em Resina', preco: 280, margemSemOverhead: 33.9, margemComOverhead: -14.8 },
  { nome: 'Prótese Metalocerâmica', preco: 1200, margemSemOverhead: -0.8, margemComOverhead: -17.9 },
]

const brl = (v: number) =>
  v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })

const brlPreciso = (v: number) =>
  v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2 })

export default function TabelaMargem() {
  const [comOverhead, setComOverhead] = useState(false)

  const noVermelho = PROCEDIMENTOS.filter((p) =>
    comOverhead ? p.margemComOverhead < 0 : p.margemSemOverhead < 0,
  ).length

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      {/* Controle */}
      <div className="flex flex-col gap-4 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <p className="text-sm font-semibold text-[#003049]">
            Margem real por procedimento
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Exemplo: clínica com R$ 24.000 de custo fixo e 176 horas de cadeira por mês.
          </p>
        </div>

        <div
          role="group"
          aria-label="Forma de cálculo da margem"
          className="inline-flex shrink-0 rounded-lg bg-slate-100 p-1"
        >
          <button
            type="button"
            onClick={() => setComOverhead(false)}
            aria-pressed={!comOverhead}
            className={`rounded-md px-3 py-1.5 text-sm font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003049] ${
              !comOverhead ? 'bg-white text-[#003049] shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            Como você calcula hoje
          </button>
          <button
            type="button"
            onClick={() => setComOverhead(true)}
            aria-pressed={comOverhead}
            className={`rounded-md px-3 py-1.5 text-sm font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003049] ${
              comOverhead ? 'bg-white text-[#003049] shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            Com o custo da estrutura
          </button>
        </div>
      </div>

      {/* Tabela */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[520px] text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500">
              <th scope="col" className="px-5 py-3 font-medium sm:px-6">Procedimento</th>
              <th scope="col" className="px-5 py-3 text-right font-medium sm:px-6">Preço</th>
              <th scope="col" className="px-5 py-3 text-right font-medium sm:px-6">Sobra</th>
              <th scope="col" className="px-5 py-3 text-right font-medium sm:px-6">Margem</th>
            </tr>
          </thead>
          <tbody>
            {PROCEDIMENTOS.map((p) => {
              const margem = comOverhead ? p.margemComOverhead : p.margemSemOverhead
              const lucro = (p.preco * margem) / 100
              const negativo = margem < 0

              return (
                <tr
                  key={p.nome}
                  className={`border-b border-slate-100 last:border-0 transition-colors duration-300 ${
                    negativo ? 'bg-red-50/70' : ''
                  }`}
                >
                  <td className="px-5 py-3.5 font-medium text-[#003049] sm:px-6">{p.nome}</td>
                  <td className="px-5 py-3.5 text-right tabular-nums text-slate-600 sm:px-6">
                    {brl(p.preco)}
                  </td>
                  <td
                    className={`px-5 py-3.5 text-right tabular-nums sm:px-6 ${
                      negativo ? 'font-semibold text-red-700' : 'text-slate-600'
                    }`}
                  >
                    {brlPreciso(lucro)}
                  </td>
                  <td
                    className={`px-5 py-3.5 text-right tabular-nums font-semibold sm:px-6 ${
                      negativo ? 'text-red-700' : 'text-[#2E9E70]'
                    }`}
                  >
                    {margem.toFixed(1).replace('.', ',')}%
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Rodapé do quadro */}
      <div className="border-t border-slate-200 px-5 py-4 sm:px-6">
        <p aria-live="polite" className="text-sm text-slate-600">
          {comOverhead ? (
            <>
              <span className="font-semibold text-red-700">
                {noVermelho} dos 8 procedimentos dão prejuízo.
              </span>{' '}
              Aluguel, folha, contador e energia entram na conta, rateados pelo tempo de cadeira
              que cada procedimento ocupa.
            </>
          ) : (
            <>
              <span className="font-semibold text-[#003049]">Nenhum procedimento dá prejuízo</span>{' '}
              quando você conta só material, laboratório e a hora do profissional. É a conta que a
              maioria das clínicas faz.
            </>
          )}
        </p>
      </div>
    </div>
  )
}
