"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Logo } from "@/components/site/logo";
import { PricingCards } from "@/components/site/pricing-cards";
import styles from "./page.module.css";

const WHATSAPP = "https://wa.me/5511943432082";
const EMAIL = "strategyalthea@gmail.com";

function XIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}
function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
      <path d="M5 13l4 4L19 7" />
    </svg>
  );
}

const PROBLEM_CARDS = [
  {
    icon: <path d="M4 20V10M12 20V4M20 20v-7" />,
    t: "Margem por procedimento",
    d: "Você sabe se algum procedimento dá prejuízo depois do custo fixo?",
  },
  {
    icon: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 3v9l6 3" />
      </>
    ),
    t: "Rateio de custo fixo",
    d: "Seu preço já embute a hora-cadeira, ou é só uma estimativa?",
  },
  {
    icon: (
      <>
        <rect x="3" y="6" width="18" height="12" rx="2" />
        <path d="M3 10h18" />
      </>
    ),
    t: "Taxa de maquininha",
    d: "Débito, crédito à vista, parcelado — cada um corta uma fatia diferente do recebido.",
  },
  {
    icon: (
      <>
        <circle cx="12" cy="12" r="2" />
        <path d="M12 12l7-4M6 6a9 9 0 0112 12" />
      </>
    ),
    t: "Detecção de desvio",
    d: "Algum procedimento custa mais que a média da própria clínica, sem ninguém notar?",
  },
];

const FEATURE_CATS = [
  {
    key: "mr",
    eyebrow: "Motor de Regras",
    tabs: [
      {
        label: "Diagnóstico Determinístico",
        title: (
          <>
            Aqui, o <b>diagnóstico</b> é sempre o mesmo, sempre explicável.
          </>
        ),
        desc: "Cada alerta nasce de uma regra fixa, não de um modelo probabilístico. O mesmo dado sempre gera o mesmo resultado — auditável, sem caixa-preta.",
        mock: (
          <>
            <div className={styles["mock-row"]}>
              <span>
                <span className={styles.dot} style={{ background: "var(--sev-red)" }} />
                Consulta de Avaliação
              </span>
              <span>−4,6%</span>
            </div>
            <div className={styles["mock-row"]}>
              <span>
                <span className={styles.dot} style={{ background: "var(--sev-amber)" }} />
                Limpeza / Profilaxia
              </span>
              <span>18,1%</span>
            </div>
            <div className={styles["mock-row"]}>
              <span>
                <span className={styles.dot} style={{ background: "var(--sev-green)" }} />
                Prótese Fixa
              </span>
              <span>42,3%</span>
            </div>
          </>
        ),
      },
      {
        label: "Alertas por Severidade",
        title: (
          <>
            Cada alerta tem uma <b>cor</b>, e a cor tem um motivo.
          </>
        ),
        desc: "Verde é margem saudável, amarelo é abaixo da média, vermelho é prejuízo. Sem ambiguidade sobre o que exige atenção primeiro.",
        mock: (
          <div className={styles["mock-bars"]}>
            <div style={{ height: "80%", background: "var(--sev-green)" }} />
            <div style={{ height: "45%", background: "var(--sev-amber)" }} />
            <div style={{ height: "20%", background: "var(--sev-red)" }} />
            <div style={{ height: "70%", background: "var(--sev-green)" }} />
            <div style={{ height: "55%", background: "var(--sev-amber)" }} />
          </div>
        ),
      },
      {
        label: "Sem IA Externa",
        title: (
          <>
            Sem chave de API, sem <b>latência</b>, sem enviar dado da clínica pra fora.
          </>
        ),
        desc: "O motor roda dentro da própria aplicação. Nenhum dado financeiro sai do seu ambiente para um provedor de IA externo.",
        mock: (
          <>
            <div className={styles["mock-row"]}>
              <span>Latência média</span>
              <span>0ms externo</span>
            </div>
            <div className={styles["mock-row"]}>
              <span>Chamadas de API</span>
              <span>0</span>
            </div>
            <div className={styles["mock-row"]}>
              <span>Dado enviado a terceiros</span>
              <span>Nenhum</span>
            </div>
          </>
        ),
      },
    ],
  },
  {
    key: "cm",
    eyebrow: "Cálculo de Margem",
    tabs: [
      {
        label: "Rateio por Hora-Cadeira",
        title: (
          <>
            O custo fixo <b>rateado</b> por minuto de cadeira, não por chute.
          </>
        ),
        desc: "Aluguel, equipe de apoio, equipamento — tudo dividido pela duração real de cada procedimento.",
        mock: (
          <>
            <div className={styles["mock-row"]}>
              <span>Custo fixo mensal</span>
              <span>R$ 30.000</span>
            </div>
            <div className={styles["mock-row"]}>
              <span>Horas úteis / mês</span>
              <span>176h</span>
            </div>
            <div className={styles["mock-row"]}>
              <span>Custo por hora-cadeira</span>
              <span>R$ 170,45</span>
            </div>
          </>
        ),
      },
      {
        label: "Decomposição de Custo",
        title: (
          <>
            Cinco componentes, <b>um</b> por um.
          </>
        ),
        desc: "Material, laboratório, hora-profissional, overhead e taxa — decompostos por procedimento, não escondidos num número só.",
        mock: (
          <div className={styles["mock-bars"]}>
            <div style={{ height: "35%" }} />
            <div style={{ height: "20%" }} />
            <div style={{ height: "55%" }} />
            <div style={{ height: "45%" }} />
            <div style={{ height: "15%" }} />
          </div>
        ),
      },
      {
        label: "Margem em Tempo Real",
        title: (
          <>
            Margem recalculada a <b>cada</b> lançamento novo.
          </>
        ),
        desc: "Sem planilha desatualizada. O número que você vê é o número de agora.",
        mock: (
          <>
            <div className={styles["mock-row"]}>
              <span>Valor cobrado</span>
              <span>R$ 950</span>
            </div>
            <div className={styles["mock-row"]}>
              <span>Custo total</span>
              <span>R$ 288</span>
            </div>
            <div className={styles["mock-row"]}>
              <span>
                <b>Margem líquida</b>
              </span>
              <span>
                <b>R$ 662</b>
              </span>
            </div>
          </>
        ),
      },
    ],
  },
  {
    key: "gf",
    eyebrow: "Gestão Financeira",
    tabs: [
      {
        label: "Receitas e Pagamentos",
        title: (
          <>
            Toda <b>receita</b> registrada, categorizada automaticamente.
          </>
        ),
        desc: "Acompanhe o que entrou, o que está a receber, e feche o caixa sem reconciliar planilha nenhuma.",
        mock: (
          <div className={styles["mock-bars"]}>
            <div style={{ height: "60%" }} />
            <div style={{ height: "75%" }} />
            <div style={{ height: "40%" }} />
            <div style={{ height: "90%" }} />
            <div style={{ height: "55%" }} />
            <div style={{ height: "70%" }} />
          </div>
        ),
      },
      {
        label: "Taxa de Maquininha",
        title: (
          <>
            Débito, crédito, parcelado — cada <b>taxa</b> calculada por transação.
          </>
        ),
        desc: "A taxa efetiva da maquininha entra na margem antes de fechar o caixa, não depois de olhar o extrato.",
        mock: (
          <>
            <div className={styles["mock-row"]}>
              <span>Débito</span>
              <span>1,39%</span>
            </div>
            <div className={styles["mock-row"]}>
              <span>Crédito à vista</span>
              <span>2,89%</span>
            </div>
            <div className={styles["mock-row"]}>
              <span>Crédito parcelado</span>
              <span>4,53%</span>
            </div>
          </>
        ),
      },
      {
        label: "Fluxo Previsível",
        title: (
          <>
            Saldo projetado pros próximos <b>30</b> dias.
          </>
        ),
        desc: "Com base em agendamentos confirmados e média de recebimento diário — não é adivinhação.",
        mock: (
          <>
            <div className={styles["mock-row"]}>
              <span>Saldo líquido (30d)</span>
              <span>R$ 20.820</span>
            </div>
            <div className={styles["mock-row"]}>
              <span>Receita confirmada</span>
              <span>R$ 12.227</span>
            </div>
          </>
        ),
      },
    ],
  },
  {
    key: "ve",
    eyebrow: "Visão Estratégica",
    tabs: [
      {
        label: "Dashboard Analítico",
        title: (
          <>
            Toda métrica da clínica, numa <b>tela</b> só.
          </>
        ),
        desc: "Margem, receita, custo, mix de recebimento — visão holística ou por categoria, sem trocar de sistema.",
        mock: (
          <div className={styles["mock-grid2"]}>
            <div className={styles.cell}>
              <div style={{ height: "60%" }} />
              <div style={{ height: "40%" }} />
              <div style={{ height: "80%" }} />
            </div>
            <div className={styles.cell}>
              <div style={{ height: "30%" }} />
              <div style={{ height: "70%" }} />
              <div style={{ height: "50%" }} />
            </div>
            <div className={styles.cell}>
              <div style={{ height: "90%" }} />
              <div style={{ height: "20%" }} />
              <div style={{ height: "65%" }} />
            </div>
            <div className={styles.cell}>
              <div style={{ height: "45%" }} />
              <div style={{ height: "55%" }} />
              <div style={{ height: "35%" }} />
            </div>
          </div>
        ),
      },
      {
        label: "Radar de Vazamentos",
        title: (
          <>
            Desvio de custo detectado <b>antes</b> de virar prejuízo acumulado.
          </>
        ),
        desc: "Compara cada procedimento contra a média da própria clínica — não contra benchmark genérico de mercado.",
        mock: (
          <>
            <div className={styles["mock-row"]}>
              <span>
                <span className={styles.dot} style={{ background: "var(--sev-red)" }} />
                Overhead 68% acima da média
              </span>
              <span>Prótese</span>
            </div>
            <div className={styles["mock-row"]}>
              <span>
                <span className={styles.dot} style={{ background: "var(--sev-amber)" }} />
                Material 20% acima
              </span>
              <span>Implante</span>
            </div>
          </>
        ),
      },
      {
        label: "Resumo Mensal",
        title: (
          <>
            Um <b>resumo</b> por mês, pronto pra reunião com o contador.
          </>
        ),
        desc: "Radar, recomendações e projeção de caixa, compilados automaticamente — sem montar apresentação manual.",
        mock: (
          <>
            <div className={styles["mock-row"]}>
              <span>Setembro · Resumo</span>
              <span>Pronto</span>
            </div>
            <div className={styles["mock-row"]}>
              <span>Alertas gerados</span>
              <span>4</span>
            </div>
          </>
        ),
      },
    ],
  },
] as const;

const SIMPLE_FEATURES = [
  {
    icon: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3a15 15 0 010 18M12 3a15 15 0 000 18" />
      </>
    ),
    t: "Sem instalação, direto no navegador",
    d: "Acesse de qualquer computador — nada pra baixar, nada pra atualizar manualmente.",
  },
  {
    icon: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M9 12l2 2 4-4" />
      </>
    ),
    t: "Motor determinístico, não caixa-preta de IA",
    d: "Todo alerta tem uma regra explicável por trás — você pode auditar o porquê de cada número.",
  },
  {
    icon: <path d="M4 7h16M4 12h16M4 17h10" />,
    t: "Já usa outro sistema? A Althea roda em paralelo",
    d: "Não substitui prontuário nem agenda — soma a inteligência financeira que falta no que você já usa.",
  },
];

const SECURITY_CARDS = [
  {
    icon: (
      <>
        <rect x="4" y="10" width="16" height="10" rx="1" />
        <path d="M8 10V7a4 4 0 018 0v3" />
      </>
    ),
    t: "Row-Level Security em todas as tabelas",
    d: "Nenhuma clínica acessa dado de outra — aplicado no banco de dados, não apenas na aplicação.",
  },
  {
    icon: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M9 12l2 2 4-4" />
      </>
    ),
    t: "Nenhuma chave de acesso privilegiado no código",
    d: "Toda consulta passa por permissão do usuário autenticado — sem atalho, sem exceção.",
  },
];

const COMPARE_ROWS = [
  ["Preço definido no feeling, sem saber o custo real de cada procedimento.", "Preço com base no custo real, decomposto em cinco componentes."],
  ["Rateio de custo fixo feito na régua, quando é feito.", "Custo fixo ratado automaticamente por hora-cadeira."],
  ["Taxa de maquininha descoberta só ao olhar o extrato.", "Taxa de cada forma de pagamento calculada antes de fechar o caixa."],
  ["Diagnóstico financeiro dependente de IA externa lendo seus dados.", "Motor de regras determinístico — sem IA externa, sem chave de API."],
  ["Isolamento de dado dependente só de política de acesso.", "Isolamento real por clínica, via Row-Level Security no banco."],
] as const;

function FeatureCard({ cat }: { cat: (typeof FEATURE_CATS)[number] }) {
  const [active, setActive] = useState(0);
  return (
    <div className={styles["feature-cat"]}>
      <span className={styles.eyebrow}>{cat.eyebrow}</span>
      <div className={styles["feature-card"]}>
        <div className={styles["tab-list"]}>
          {cat.tabs.map((tab, i) => (
            <button
              key={tab.label}
              className={`${styles["tab-item"]} ${i === active ? styles.active : ""}`}
              onClick={() => setActive(i)}
              type="button"
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className={styles["tab-panes"]}>
          <div className={`${styles["tab-pane"]} ${styles.active}`}>
            <div className={styles["tab-text"]}>
              <h4>{cat.tabs[active].title}</h4>
              <p>{cat.tabs[active].desc}</p>
            </div>
            <div className={styles.mock}>
              <div className={styles["mock-bar"]}>
                <span />
                <span />
                <span />
              </div>
              <div className={styles["mock-body"]}>{cat.tabs[active].mock}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LandingPage() {
  const rootRef = useRef<HTMLDivElement>(null);
  const [formStatus, setFormStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const previousScrollBehavior = document.documentElement.style.scrollBehavior;
    document.documentElement.style.scrollBehavior = "smooth";
    return () => {
      document.documentElement.style.scrollBehavior = previousScrollBehavior;
    };
  }, []);

  return (
    <div className={styles.siteRoot} ref={rootRef}>
      <div className={styles.wrap}>
        <nav>
          <Logo variant="navy" />
          <div className={styles["nav-links"]}>
            <a href="#produto">Produto</a>
            <a href="#metodologia">Metodologia</a>
            <a href="#planos">Planos</a>
            <a href="#seguranca">Segurança</a>
            <a href="#faq">Perguntas frequentes</a>
          </div>
          <div className={styles["nav-right"]}>
            <Link href="/login" style={{ fontSize: "14.5px", fontWeight: 500, color: "var(--ink-soft)" }}>
              Entrar
            </Link>
            <a href="#planos" className={styles.btn}>
              Criar conta
            </a>
          </div>
        </nav>
      </div>

      {/* ===== HERO ===== */}
      <div className={styles["hero-outer"]}>
        <div className={styles.wrap}>
          <div className={styles["hero-card"]}>
            <h1>
              O único <span className={styles.accent}>motor financeiro determinístico</span> feito para sua
              clínica lucrar mais
            </h1>
            <p>
              Não importa o tamanho da sua clínica: com a <b>Althea</b> você sabe exatamente onde está o
              lucro — procedimento por procedimento, sem planilha e sem estimativa.
            </p>
            <div className={styles["hero-ctas"]}>
              <a href="#planos" className={styles.btn}>
                Testar grátis por 30 dias
              </a>
              <a href="#contato" className={styles["btn-ghost"]}>
                Fale com um especialista
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* ===== PROBLEM GRID ===== */}
      <section className={styles.wrap} id="produto">
        <h2 className={styles["problem-head"]}>O motor financeiro ideal para os principais desafios da sua clínica</h2>
        <div className={styles["problem-grid"]}>
          {PROBLEM_CARDS.map((c) => (
            <div className={styles["p-card"]} key={c.t}>
              <div className={styles["icon-badge"]}>
                <svg viewBox="0 0 24 24">{c.icon}</svg>
              </div>
              <h4>{c.t}</h4>
              <p>{c.d}</p>
            </div>
          ))}
          <div className={`${styles["p-card"]} ${styles.ctaCell}`}>
            <div>
              <h4>Vamos dar o próximo passo?</h4>
              <p>Fale com a gente e veja como resolvemos esses desafios na prática.</p>
            </div>
            <a href="#contato" className={styles.btn}>
              Fale com um especialista
            </a>
          </div>
          <div className={styles["p-card"]}>
            <div className={styles["icon-badge"]}>
              <svg viewBox="0 0 24 24">
                <rect x="4" y="10" width="16" height="10" rx="1" />
                <path d="M8 10V7a4 4 0 018 0v3" />
              </svg>
            </div>
            <h4>Segurança dos dados</h4>
            <p>Seus dados financeiros ficam isolados por construção, não só por política de acesso?</p>
          </div>
        </div>
      </section>

      {/* ===== LEAD FORM ===== */}
      <div className={styles["form-outer"]}>
        <section className={styles.wrap}>
          <div className={styles["form-card"]} id="contato">
            <h3>Comece agora</h3>
            <p>Ao preencher o formulário, um dos nossos especialistas entra em contato para demonstrar a Althea, adequando às necessidades da sua clínica.</p>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (formStatus === "sending" || formStatus === "sent") return;

                const form = e.currentTarget;
                const data = new FormData(form);
                setFormStatus("sending");

                try {
                  const res = await fetch("/api/contato", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      nome: data.get("nome"),
                      email: data.get("email"),
                      whatsapp: data.get("whatsapp"),
                      clinica: data.get("clinica"),
                    }),
                  });

                  if (!res.ok) throw new Error("request failed");
                  setFormStatus("sent");
                  form.reset();
                } catch {
                  setFormStatus("error");
                }
              }}
            >
              <div className={styles["form-grid"]}>
                <div className={styles.field}>
                  <label>Nome</label>
                  <input type="text" name="nome" placeholder="Seu nome" required />
                </div>
                <div className={styles.field}>
                  <label>E-mail</label>
                  <input type="email" name="email" placeholder="voce@clinica.com" required />
                </div>
                <div className={styles.field}>
                  <label>WhatsApp</label>
                  <input type="tel" name="whatsapp" placeholder="+55 47 90000-0000" required />
                </div>
                <div className={styles.field}>
                  <label>Nome da clínica</label>
                  <input type="text" name="clinica" placeholder="Sua clínica" required />
                </div>
              </div>
              <button type="submit" className={styles.btn} disabled={formStatus === "sending" || formStatus === "sent"}>
                {formStatus === "sent"
                  ? "Recebemos, obrigado!"
                  : formStatus === "sending"
                    ? "Enviando…"
                    : "Próximo"}
              </button>
              {formStatus === "error" && (
                <p className={styles["form-note"]} style={{ color: "var(--sev-red)" }}>
                  Não conseguimos enviar agora. Tenta de novo ou chama direto no WhatsApp.
                </p>
              )}
              <p className={styles["form-note"]}>
                Prefere falar direto?{" "}
                <a href={WHATSAPP} target="_blank" rel="noopener noreferrer" style={{ color: "var(--navy)", fontWeight: 600 }}>
                  Chama no WhatsApp
                </a>
                .
              </p>
            </form>
          </div>
        </section>
      </div>

      {/* ===== TABBED FEATURE SHOWCASE ===== */}
      <section className={styles.wrap} id="metodologia">
        <h2 className={styles["problem-head"]}>Soluções pensadas sob medida para a inteligência financeira da sua clínica</h2>
        {FEATURE_CATS.map((cat) => (
          <FeatureCard cat={cat} key={cat.key} />
        ))}
      </section>

      {/* ===== 3 SIMPLE FEATURES ===== */}
      <section className={styles.wrap}>
        <div className={styles["compare-head"]} style={{ textAlign: "left", maxWidth: "100%" }}>
          <h2 style={{ fontSize: "clamp(1.4rem,2.8vw,1.9rem)" }}>Solução completa e segura: a melhor experiência para sua clínica</h2>
        </div>
        <div className={styles["simple-grid"]}>
          {SIMPLE_FEATURES.map((f) => (
            <div className={styles["s-card"]} key={f.t}>
              <svg viewBox="0 0 24 24">{f.icon}</svg>
              <h4>{f.t}</h4>
              <p>{f.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ===== SECURITY ===== */}
      <div className={styles["sec-outer"]}>
        <section className={styles.wrap} id="seguranca">
          <div className={styles["compare-head"]} style={{ textAlign: "left", maxWidth: "100%" }}>
            <span className={styles.eyebrow}>Segurança e Privacidade</span>
            <h2 style={{ fontSize: "clamp(1.5rem,3vw,2.1rem)", marginTop: "10px" }}>
              Dados financeiros da sua clínica, isolados por construção
            </h2>
          </div>
          <div className={styles["sec-grid"]}>
            {SECURITY_CARDS.map((c) => (
              <div className={styles["sec-card"]} key={c.t}>
                <svg viewBox="0 0 24 24">{c.icon}</svg>
                <h4>{c.t}</h4>
                <p>{c.d}</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* ===== COMPARISON TABLE ===== */}
      <section className={styles.wrap}>
        <div className={styles["compare-head"]}>
          <h2>Transforme o caos em clareza com a Althea</h2>
          <p>Sua clínica merece decisão baseada em dado real, não em planilha desatualizada ou opinião.</p>
        </div>
        <div className={styles["compare-cols"]}>
          <div className={`${styles["compare-colhead"]} ${styles.no}`}>Sem a Althea</div>
          <div className={`${styles["compare-colhead"]} ${styles.yes}`}>Com a Althea</div>
          {COMPARE_ROWS.map((row) => (
            <Fragment key={row[0]}>
              <div className={`${styles["compare-cell"]} ${styles.no}`}>
                <XIcon />
                {row[0]}
              </div>
              <div className={`${styles["compare-cell"]} ${styles.yes}`}>
                <CheckIcon />
                {row[1]}
              </div>
            </Fragment>
          ))}
        </div>
      </section>

      {/* ===== PLANOS ===== */}
      <section className={styles.wrap} id="planos">
        <div className={styles["pricing-hero"]} style={{ paddingTop: 0 }}>
          <span className={styles.eyebrow}>Planos</span>
          <h2 style={{ fontSize: "clamp(1.5rem,3vw,2.1rem)", marginTop: "10px", fontWeight: 800 }}>
            Comece de graça. Continue no plano que fizer sentido.
          </h2>
          <p>30 dias grátis com acesso completo, sem cartão de crédito. Depois, escolha o Essencial ou o Profissional — sem fidelidade.</p>
        </div>
        <PricingCards />
      </section>

      {/* ===== ACCESS ===== */}
      <section className={styles.wrap}>
        <div className={styles["access-card"]}>
          <div>
            <h3>Controle sua clínica de forma rápida, prática e de qualquer lugar.</h3>
            <p>A Althea roda no navegador — sem aplicativo pra instalar. Acesse o dashboard financeiro do computador do consultório, de casa, ou de qualquer dispositivo com internet.</p>
            <a href="#contato" className={styles.btn} style={{ marginTop: "20px" }}>
              Fale com um especialista
            </a>
          </div>
          <div className={styles["access-visual"]}>
            <svg viewBox="0 0 24 24">
              <rect x="3" y="4" width="18" height="13" rx="2" />
              <path d="M8 21h8M12 17v4" />
            </svg>
          </div>
        </div>
      </section>

      {/* ===== FOOTER ===== */}
      <footer id="faq">
        <div className={styles.wrap}>
          <div className={styles["foot-top"]}>
            <div className={styles["foot-brand"]}>
              <Logo variant="white" />
              <p>Motor financeiro determinístico para clínicas multiprofissionais formalizadas — Simples Nacional e Lucro Presumido.</p>
            </div>
            <div>
              <h5>Produto</h5>
              <div className={styles.flinks}>
                <a href="#produto">Motor de Regras</a>
                <a href="#metodologia">Metodologia</a>
                <a href="#seguranca">Segurança</a>
              </div>
            </div>
            <div>
              <h5>Empresa</h5>
              <div className={styles.flinks}>
                <a href="#">Sobre</a>
                <a href="#">FECAP</a>
                <a href="#contato">Contato</a>
              </div>
            </div>
            <div>
              <h5>Suporte</h5>
              <div className={styles.flinks}>
                <a href={`mailto:${EMAIL}`}>Fale com a gente</a>
                <a href={WHATSAPP} target="_blank" rel="noopener noreferrer">
                  WhatsApp
                </a>
              </div>
            </div>
          </div>
          <div className={styles["foot-bottom"]}>
            © {new Date().getFullYear()} Althea. Todos os direitos reservados.
            {" · "}
            <Link href="/privacidade" style={{ color: "rgba(255,255,255,0.65)", textDecoration: "underline" }}>
              Política de Privacidade
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
