import type { Metadata } from 'next'
import Link from 'next/link'
import TabelaMargem from '@/components/site/tabela-margem'
import CalculadoraHora from '@/components/site/calculadora-hora'
import Reveal from '@/components/site/reveal'

export const metadata: Metadata = {
  title: 'Althea — quanto sobra de cada atendimento da sua clínica',
  description:
    'A Althea calcula a margem real de cada procedimento da sua clínica, com o custo da estrutura incluído. Para clínicas odontológicas e multiprofissionais.',
}

const WHATSAPP = 'https://wa.me/5511943432082'
const EMAIL = 'enzomenoti08@gmail.com'

const MODULOS = [
  { t: 'Precificação', d: 'A margem real de cada procedimento, com aluguel, folha e contador rateados pelo tempo de cadeira que ele ocupa.' },
  { t: 'Financeiro', d: 'Receitas e despesas por categoria, com o resultado do mês comparado ao anterior. Sem planilha paralela.' },
  { t: 'Agenda e pacientes', d: 'O atendimento realizado alimenta o financeiro sozinho. Você lança uma vez, não duas.' },
  { t: 'Radar de vazamentos', d: 'Compara os últimos 30 dias com os 30 anteriores e aponta onde o dinheiro começou a escapar.' },
  { t: 'Relatórios', d: 'O que aconteceu no período, organizado para você levar à conversa com o contador.' },
  { t: 'CRM', d: 'Quem pediu orçamento e não voltou. O paciente que já custou marketing e ficou parado.' },
]

const FAQ = [
  { q: 'A Althea substitui o meu sistema de prontuário?', a: 'Não, e não tenta. Prontuário, anamnese, odontograma e imagem continuam onde estão. A Althea responde a pergunta que esses sistemas não respondem: se o preço que você cobra por cada procedimento cobre o que ele custa.' },
  { q: 'Preciso de contador para usar?', a: 'A Althea foi feita para clínicas já formalizadas como PJ, que normalmente já têm contador. Ela não substitui o contador: ele fecha o mês da empresa, ela mostra o resultado por procedimento e por período.' },
  { q: 'Quanto trabalho dá para começar a ver algo útil?', a: 'Três números de custo fixo e os dez procedimentos mais frequentes já mostram quais dão prejuízo. Isso costuma levar menos de uma hora.' },
  { q: 'E se eu não souber quanto gasto de material em cada procedimento?', a: 'Estimativa serve. Um número aproximado hoje vale mais que um número exato em duas semanas, e o erro de estimativa raramente é o que faz um procedimento virar prejuízo.' },
  { q: 'Meus dados ficam separados dos de outras clínicas?', a: 'Sim. Cada clínica só enxerga os próprios dados, e o isolamento é aplicado no banco, não apenas na tela.' },
]

export default function SitePage() {
  return (
    <div className="min-h-screen bg-white text-slate-700 antialiased">
      <header className="sticky top-0 z-50 border-b border-white/10 bg-[#003049]/90 backdrop-blur">
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 sm:px-8">
          <span className="text-lg font-semibold tracking-tight text-white">Althea</span>
          <div className="flex items-center gap-1 sm:gap-3">
            <a href="#como-funciona" className="hidden rounded-lg px-3 py-2 text-sm font-medium text-slate-300 transition hover:text-white sm:block">Como funciona</a>
            <a href="#perguntas" className="hidden rounded-lg px-3 py-2 text-sm font-medium text-slate-300 transition hover:text-white sm:block">Perguntas</a>
            <Link href="/login" className="rounded-lg px-3 py-2 text-sm font-medium text-slate-300 transition hover:text-white">Entrar</Link>
            <a href={WHATSAPP} target="_blank" rel="noopener noreferrer" className="rounded-lg bg-[#2E9E70] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#268a60]">Falar com a gente</a>
          </div>
        </nav>
      </header>

      <main>
        <section className="relative overflow-hidden bg-[#003049]">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.16]" style={{ backgroundImage: 'linear-gradient(to right, rgba(255,255,255,0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.14) 1px, transparent 1px)', backgroundSize: '56px 56px', maskImage: 'radial-gradient(ellipse 90% 70% at 30% 0%, #000 30%, transparent 100%)', WebkitMaskImage: 'radial-gradient(ellipse 90% 70% at 30% 0%, #000 30%, transparent 100%)' }} />
          <div aria-hidden="true" className="pointer-events-none absolute -right-32 -top-24 h-[420px] w-[420px] rounded-full bg-[#2E9E70] opacity-20 blur-[130px]" />

          <div className="relative mx-auto grid max-w-6xl gap-12 px-5 pb-20 pt-16 sm:px-8 sm:pb-24 sm:pt-20 lg:grid-cols-[1.15fr_1fr] lg:items-center lg:gap-16">
            <Reveal>
              <div>
                <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium uppercase tracking-wide text-[#2E9E70]">Inteligência financeira para clínicas</p>
                <h1 className="mt-6 text-4xl font-semibold leading-[1.05] tracking-tight text-white sm:text-5xl lg:text-6xl">
                  Você sabe quantos pacientes atendeu.
                  <span className="mt-2 block text-slate-400">Sabe quanto sobrou de cada um?</span>
                </h1>
                <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate-300">
                  A maioria das clínicas calcula o custo de um procedimento somando material, laboratório e a hora do profissional. Falta a parte mais cara: o aluguel, a folha, o contador e a energia que correm enquanto a cadeira está ocupada.
                </p>
                <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                  <a href={WHATSAPP} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center rounded-lg bg-[#2E9E70] px-6 py-3 text-base font-medium text-white transition hover:bg-[#268a60]">Agendar uma conversa</a>
                  <a href="#tabela" className="inline-flex items-center justify-center rounded-lg border border-white/20 px-6 py-3 text-base font-medium text-white transition hover:bg-white/10">Ver a conta na prática</a>
                </div>
              </div>
            </Reveal>

            <Reveal delay={140}>
              <CalculadoraHora />
            </Reveal>
          </div>
        </section>

        <section className="border-b border-slate-200">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
            <Reveal>
              <h2 className="max-w-2xl text-3xl font-semibold leading-tight tracking-tight text-[#003049] sm:text-4xl">O prejuízo não aparece no extrato. Aparece na agenda cheia.</h2>
            </Reveal>
            <div className="mt-10 grid gap-10 sm:grid-cols-3">
              {[
                { t: 'O mais vendido pode ser o que mais custa', d: 'Um procedimento longo e barato ocupa a cadeira por horas. Parece lucrativo até você dividir o custo fixo pelo tempo que ele consome.' },
                { t: 'A tabela de preços envelhece sozinha', d: 'O aluguel subiu, o laboratório reajustou, a folha aumentou. O preço continua o de dois anos atrás porque ninguém refez a conta.' },
                { t: 'O contador fecha o mês, não o procedimento', d: 'Ele diz se a clínica deu lucro. Não diz qual atendimento puxou o resultado para baixo.' },
              ].map((item, i) => (
                <Reveal key={item.t} delay={i * 110}>
                  <div className="border-t-2 border-[#D4820A] pt-5">
                    <h3 className="text-base font-semibold text-[#003049]">{item.t}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.d}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <section id="tabela" className="scroll-mt-20 bg-slate-50">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
            <Reveal>
              <div className="max-w-2xl">
                <h2 className="text-3xl font-semibold leading-tight tracking-tight text-[#003049] sm:text-4xl">Os mesmos preços. Duas contas diferentes.</h2>
                <p className="mt-4 text-base leading-relaxed text-slate-600">A única coisa que muda entre um botão e outro é se o custo da estrutura entra na conta. Quatro procedimentos que pareciam lucrativos passam a dar prejuízo.</p>
              </div>
            </Reveal>
            <Reveal delay={120} className="mt-10">
              <TabelaMargem />
            </Reveal>
            <Reveal delay={200}>
              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-500">Números ilustrativos de uma clínica com custo fixo de R$ 24.000 e 176 horas de cadeira por mês. Na sua clínica, a conta é feita com os seus.</p>
            </Reveal>
          </div>
        </section>

        <section id="como-funciona" className="scroll-mt-20 border-y border-slate-200">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
            <Reveal>
              <h2 className="max-w-2xl text-3xl font-semibold leading-tight tracking-tight text-[#003049] sm:text-4xl">Três informações, uma vez. O resto a Althea calcula.</h2>
            </Reveal>

            <ol className="mt-10 grid gap-px overflow-hidden rounded-2xl border border-slate-200 bg-slate-200 sm:grid-cols-3">
              {[
                { n: '1', t: 'Você informa o custo fixo', d: 'Aluguel, folha, contador, energia, software — o total que sai por mês — e quantas horas de cadeira a clínica tem.' },
                { n: '2', t: 'Cadastra os procedimentos', d: 'Preço, duração, material e laboratório. Os dez mais frequentes já bastam para o problema aparecer.' },
                { n: '3', t: 'Vê a margem de cada um', d: 'Com o custo da estrutura rateado pelo tempo de cadeira. O que está no vermelho aparece no vermelho.' },
              ].map((step, i) => (
                <li key={step.n} className="bg-white p-6 transition-colors hover:bg-slate-50">
                  <Reveal delay={i * 110}>
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#003049] text-sm font-semibold text-white">{step.n}</span>
                    <h3 className="mt-4 text-base font-semibold text-[#003049]">{step.t}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">{step.d}</p>
                  </Reveal>
                </li>
              ))}
            </ol>

            <Reveal>
              <h3 className="mt-16 text-xl font-semibold tracking-tight text-[#003049]">O que vem junto</h3>
            </Reveal>
            <div className="mt-6 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {MODULOS.map((f, i) => (
                <Reveal key={f.t} delay={(i % 3) * 90}>
                  <div className="border-t-2 border-[#2E9E70] pt-4">
                    <h4 className="text-base font-semibold text-[#003049]">{f.t}</h4>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">{f.d}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-slate-50">
          <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
            <div className="grid gap-12 lg:grid-cols-2">
              <Reveal>
                <div>
                  <h2 className="text-3xl font-semibold leading-tight tracking-tight text-[#003049] sm:text-4xl">Para quem a Althea foi feita</h2>
                  <ul className="mt-6 space-y-4">
                    {[
                      'Clínicas já formalizadas como PJ, no Simples Nacional ou Lucro Presumido, com contador.',
                      'Odontologia, fisioterapia, psicologia e clínicas multiprofissionais.',
                      'Estrutura própria com custo fixo relevante: aluguel, equipe, equipamento.',
                      'Dono que decide preço e quer parar de decidir no achismo.',
                    ].map((item) => (
                      <li key={item} className="flex gap-3 text-slate-600">
                        <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#2E9E70]" />
                        <span className="text-base leading-relaxed">{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </Reveal>

              <Reveal delay={140}>
                <div className="h-full rounded-2xl border border-[#D4820A]/30 bg-[#D4820A]/[0.06] p-6 sm:p-8">
                  <h3 className="text-lg font-semibold text-[#003049]">A Althea não substitui seu prontuário</h3>
                  <p className="mt-3 text-sm leading-relaxed text-slate-600">Sistemas de gestão clínica cuidam do prontuário, da anamnese, do odontograma e do agendamento. A Althea cuida da pergunta que eles não respondem: se o que você cobra por cada procedimento cobre o que ele custa.</p>
                  <p className="mt-4 text-sm leading-relaxed text-slate-600">Se você já usa um sistema clínico e continua sem saber a margem de uma prótese, é exatamente esse o espaço que a Althea ocupa.</p>
                </div>
              </Reveal>
            </div>
          </div>
        </section>

        <section id="perguntas" className="scroll-mt-20 border-y border-slate-200">
          <div className="mx-auto max-w-3xl px-5 py-16 sm:px-8 sm:py-20">
            <Reveal>
              <h2 className="text-3xl font-semibold leading-tight tracking-tight text-[#003049] sm:text-4xl">Perguntas que aparecem sempre</h2>
            </Reveal>
            <div className="mt-8 divide-y divide-slate-200 border-y border-slate-200">
              {FAQ.map((item, i) => (
                <Reveal key={item.q} delay={i * 70}>
                  <details className="group py-5">
                    <summary className="flex cursor-pointer list-none items-start justify-between gap-6 text-base font-medium text-[#003049]">
                      {item.q}
                      <span aria-hidden="true" className="mt-1 shrink-0 text-xl leading-none text-[#2E9E70] transition-transform duration-200 group-open:rotate-45">+</span>
                    </summary>
                    <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600">{item.a}</p>
                  </details>
                </Reveal>
              ))}
            </div>
            <Reveal>
              <p className="mt-8 text-sm text-slate-600">
                Ficou alguma de fora?{' '}
                <a href={WHATSAPP} target="_blank" rel="noopener noreferrer" className="font-medium text-[#2E9E70] underline underline-offset-4 hover:text-[#268a60]">Manda no WhatsApp</a>{' '}
                — quem responde é a gente, não um robô.
              </p>
            </Reveal>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-24">
          <Reveal>
            <div className="relative overflow-hidden rounded-3xl bg-[#003049] px-6 py-14 text-center sm:px-12 sm:py-20">
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 left-1/2 h-[360px] w-[360px] -translate-x-1/2 rounded-full bg-[#2E9E70] opacity-20 blur-[120px]" />
              <div className="relative">
                <h2 className="mx-auto max-w-2xl text-3xl font-semibold leading-tight tracking-tight text-white sm:text-4xl">Vamos calcular a margem real da sua clínica juntos</h2>
                <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-slate-300">Estamos trabalhando lado a lado com um número pequeno de clínicas para ajustar o produto ao dia a dia real. Em uma conversa de uma hora, seus procedimentos entram no sistema e você sai sabendo quais dão prejuízo.</p>
                <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
                  <a href={WHATSAPP} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center rounded-lg bg-[#2E9E70] px-6 py-3 text-base font-medium text-white transition hover:bg-[#268a60]">Falar no WhatsApp</a>
                  <a href={`mailto:${EMAIL}`} className="inline-flex items-center justify-center rounded-lg border border-white/25 px-6 py-3 text-base font-medium text-white transition hover:bg-white/10">Mandar um e-mail</a>
                </div>
              </div>
            </div>
          </Reveal>
        </section>
      </main>

      <footer className="border-t border-slate-200">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-8 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div>
            <span className="text-base font-semibold text-[#003049]">Althea</span>
            <p className="mt-1 text-xs text-slate-500">Inteligência financeira para clínicas de saúde.</p>
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <a href={`mailto:${EMAIL}`} className="transition hover:text-[#003049]">{EMAIL}</a>
            <a href={WHATSAPP} target="_blank" rel="noopener noreferrer" className="transition hover:text-[#003049]">WhatsApp</a>
            <Link href="/login" className="transition hover:text-[#003049]">Entrar</Link>
            <span>© {new Date().getFullYear()} Althea</span>
          </div>
        </div>
      </footer>
    </div>
  )
}