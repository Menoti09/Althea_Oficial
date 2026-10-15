"use client";

import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { Logo } from "@/components/site/logo";
import { PricingCards } from "@/components/site/pricing-cards";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { useT } from "@/components/i18n/i18n-provider";
import { rich } from "@/lib/i18n/rich";
import type { SiteMessages } from "@/lib/i18n/messages/site";
import type { ContaResumo } from "@/lib/planos/conta";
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

// Ícones na mesma ordem dos cards em lib/i18n/messages/site.ts.
const PROBLEM_ICONS: ReactNode[] = [
  <path key="0" d="M4 20V10M12 20V4M20 20v-7" />,
  <Fragment key="1">
    <circle cx="12" cy="12" r="9" />
    <path d="M12 3v9l6 3" />
  </Fragment>,
  <Fragment key="2">
    <rect x="3" y="6" width="18" height="12" rx="2" />
    <path d="M3 10h18" />
  </Fragment>,
  <Fragment key="3">
    <circle cx="12" cy="12" r="2" />
    <path d="M12 12l7-4M6 6a9 9 0 0112 12" />
  </Fragment>,
];

const SIMPLE_ICONS: ReactNode[] = [
  <Fragment key="0">
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18M12 3a15 15 0 010 18M12 3a15 15 0 000 18" />
  </Fragment>,
  <Fragment key="1">
    <circle cx="12" cy="12" r="9" />
    <path d="M9 12l2 2 4-4" />
  </Fragment>,
  <path key="2" d="M4 7h16M4 12h16M4 17h10" />,
];

const SECURITY_ICONS: ReactNode[] = [
  <Fragment key="0">
    <rect x="4" y="10" width="16" height="10" rx="1" />
    <path d="M8 10V7a4 4 0 018 0v3" />
  </Fragment>,
  <Fragment key="1">
    <circle cx="12" cy="12" r="9" />
    <path d="M9 12l2 2 4-4" />
  </Fragment>,
];

const RED = "var(--sev-red)";
const AMBER = "var(--sev-amber)";
const GREEN = "var(--sev-green)";

type Visual =
  | { tipo: "rows"; dots?: string[]; boldLast?: boolean }
  | { tipo: "bars"; barras: { h: string; cor?: string }[] }
  | { tipo: "grid" };

// [categoria][aba] — o texto de cada linha vem de messages.site.metodologia.
const VISUAIS: Visual[][] = [
  [
    { tipo: "rows", dots: [RED, AMBER, GREEN] },
    {
      tipo: "bars",
      barras: [
        { h: "80%", cor: GREEN },
        { h: "45%", cor: AMBER },
        { h: "20%", cor: RED },
        { h: "70%", cor: GREEN },
        { h: "55%", cor: AMBER },
      ],
    },
    { tipo: "rows" },
  ],
  [
    { tipo: "rows" },
    { tipo: "bars", barras: [{ h: "35%" }, { h: "20%" }, { h: "55%" }, { h: "45%" }, { h: "15%" }] },
    { tipo: "rows", boldLast: true },
  ],
  [
    { tipo: "bars", barras: [{ h: "60%" }, { h: "75%" }, { h: "40%" }, { h: "90%" }, { h: "55%" }, { h: "70%" }] },
    { tipo: "rows" },
    { tipo: "rows" },
  ],
  [{ tipo: "grid" }, { tipo: "rows", dots: [RED, AMBER] }, { tipo: "rows" }],
];

const GRID_CELLS = [
  ["60%", "40%", "80%"],
  ["30%", "70%", "50%"],
  ["90%", "20%", "65%"],
  ["45%", "55%", "35%"],
];

function Mock({ visual, rows }: { visual: Visual; rows: string[][] }) {
  if (visual.tipo === "bars") {
    return (
      <div className={styles["mock-bars"]}>
        {visual.barras.map((barra, i) => (
          <div key={i} style={{ height: barra.h, ...(barra.cor ? { background: barra.cor } : {}) }} />
        ))}
      </div>
    );
  }
  if (visual.tipo === "grid") {
    return (
      <div className={styles["mock-grid2"]}>
        {GRID_CELLS.map((cell, i) => (
          <div key={i} className={styles.cell}>
            {cell.map((h, j) => (
              <div key={j} style={{ height: h }} />
            ))}
          </div>
        ))}
      </div>
    );
  }
  return (
    <>
      {rows.map(([label, valor], i) => {
        const bold = visual.boldLast && i === rows.length - 1;
        const dot = visual.dots?.[i];
        return (
          <div key={label} className={styles["mock-row"]}>
            <span>
              {dot && <span className={styles.dot} style={{ background: dot }} />}
              {bold ? <b>{label}</b> : label}
            </span>
            <span>{bold ? <b>{valor}</b> : valor}</span>
          </div>
        );
      })}
    </>
  );
}

function FeatureCard({
  cat,
  visuais,
}: {
  cat: SiteMessages["metodologia"]["cats"][number];
  visuais: Visual[];
}) {
  const [active, setActive] = useState(0);
  const tab = cat.tabs[active];
  return (
    <div className={styles["feature-cat"]}>
      <span className={styles.eyebrow}>{cat.eyebrow}</span>
      <div className={styles["feature-card"]}>
        <div className={styles["tab-list"]}>
          {cat.tabs.map((item, i) => (
            <button
              key={item.label}
              className={`${styles["tab-item"]} ${i === active ? styles.active : ""}`}
              onClick={() => setActive(i)}
              type="button"
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className={styles["tab-panes"]}>
          <div className={`${styles["tab-pane"]} ${styles.active}`}>
            <div className={styles["tab-text"]}>
              <h4>{rich(tab.title)}</h4>
              <p>{tab.desc}</p>
            </div>
            <div className={styles.mock}>
              <div className={styles["mock-bar"]}>
                <span />
                <span />
                <span />
              </div>
              <div className={styles["mock-body"]}>
                <Mock visual={visuais[active]} rows={tab.rows} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LandingPage({ conta }: { conta: ContaResumo | null }) {
  const t = useT().site;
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
            <a href="#produto">{t.nav.produto}</a>
            <a href="#metodologia">{t.nav.metodologia}</a>
            <a href="#planos">{t.nav.planos}</a>
            <a href="#seguranca">{t.nav.seguranca}</a>
            <a href="#faq">{t.nav.faq}</a>
          </div>
          <div className={styles["nav-right"]}>
            <span className={styles["nav-prefs"]}>
              <ThemeToggle />
              <LanguageSwitcher />
            </span>
            {conta ? (
              <Link href={conta.semClinica ? "/onboarding" : "/dashboard"} className={styles.btn}>
                {t.planos.irSistema}
              </Link>
            ) : (
              <>
                <Link href="/login" className={styles["nav-login"]}>
                  {t.nav.entrar}
                </Link>
                <a href="#planos" className={styles.btn}>
                  {t.nav.criarConta}
                </a>
              </>
            )}
          </div>
        </nav>
      </div>

      {/* ===== HERO ===== */}
      <div className={styles["hero-outer"]}>
        <div className={styles.wrap}>
          <div className={styles["hero-card"]}>
            <h1>
              {t.hero.tituloAntes}
              <span className={styles.accent}>{t.hero.tituloDestaque}</span>
              {t.hero.tituloDepois}
            </h1>
            <p>{rich(t.hero.texto)}</p>
            <div className={styles["hero-ctas"]}>
              <a href="#planos" className={styles.btn}>
                {t.hero.ctaTeste}
              </a>
              <a href="#contato" className={styles["btn-ghost"]}>
                {t.hero.ctaEspecialista}
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* ===== PROBLEM GRID ===== */}
      <section className={styles.wrap} id="produto">
        <h2 className={styles["problem-head"]}>{t.problemas.titulo}</h2>
        <div className={styles["problem-grid"]}>
          {t.problemas.cards.map((c, i) => (
            <div className={styles["p-card"]} key={c.t}>
              <div className={styles["icon-badge"]}>
                <svg viewBox="0 0 24 24">{PROBLEM_ICONS[i]}</svg>
              </div>
              <h4>{c.t}</h4>
              <p>{c.d}</p>
            </div>
          ))}
          <div className={`${styles["p-card"]} ${styles.ctaCell}`}>
            <div>
              <h4>{t.problemas.ctaTitulo}</h4>
              <p>{t.problemas.ctaTexto}</p>
            </div>
            <a href="#contato" className={styles.btn}>
              {t.hero.ctaEspecialista}
            </a>
          </div>
          <div className={styles["p-card"]}>
            <div className={styles["icon-badge"]}>
              <svg viewBox="0 0 24 24">{SECURITY_ICONS[0]}</svg>
            </div>
            <h4>{t.problemas.segurancaTitulo}</h4>
            <p>{t.problemas.segurancaTexto}</p>
          </div>
        </div>
      </section>

      {/* ===== LEAD FORM ===== */}
      <div className={styles["form-outer"]}>
        <section className={styles.wrap}>
          <div className={styles["form-card"]} id="contato">
            {formStatus === "sent" ? (
              <div role="status">
                <h3>{t.form.sucessoTitulo}</h3>
                <p>{t.form.sucessoTexto}</p>
                <a
                  href={WHATSAPP}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.btn}
                  style={{ marginTop: "20px" }}
                >
                  {t.form.sucessoWhats}
                </a>
              </div>
            ) : (
            <>
            <h3>{t.form.titulo}</h3>
            <p>{t.form.texto}</p>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (formStatus === "sending") return;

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
                  <label>{t.form.nome}</label>
                  <input type="text" name="nome" placeholder={t.form.nomePh} required />
                </div>
                <div className={styles.field}>
                  <label>{t.form.email}</label>
                  <input type="email" name="email" placeholder="voce@clinica.com" required />
                </div>
                <div className={styles.field}>
                  <label>{t.form.whatsapp}</label>
                  <input type="tel" name="whatsapp" placeholder="+55 47 90000-0000" required />
                </div>
                <div className={styles.field}>
                  <label>{t.form.clinica}</label>
                  <input type="text" name="clinica" placeholder={t.form.clinicaPh} required />
                </div>
              </div>
              <button type="submit" className={styles.btn} disabled={formStatus === "sending"}>
                {formStatus === "sending" ? t.form.enviando : t.form.proximo}
              </button>
              {formStatus === "error" && (
                <p className={styles["form-note"]} style={{ color: "var(--sev-red)" }}>
                  {t.form.erro}
                </p>
              )}
              <p className={styles["form-note"]}>
                {t.form.prefere}{" "}
                <a href={WHATSAPP} target="_blank" rel="noopener noreferrer" style={{ color: "var(--navy)", fontWeight: 600 }}>
                  {t.form.chama}
                </a>
                .
              </p>
            </form>
            </>
            )}
          </div>
        </section>
      </div>

      {/* ===== TABBED FEATURE SHOWCASE ===== */}
      <section className={styles.wrap} id="metodologia">
        <h2 className={styles["problem-head"]}>{t.metodologia.titulo}</h2>
        {t.metodologia.cats.map((cat, i) => (
          <FeatureCard cat={cat} visuais={VISUAIS[i]} key={i} />
        ))}
      </section>

      {/* ===== 3 SIMPLE FEATURES ===== */}
      <section className={styles.wrap}>
        <div className={styles["compare-head"]} style={{ textAlign: "left", maxWidth: "100%" }}>
          <h2 style={{ fontSize: "clamp(1.4rem,2.8vw,1.9rem)" }}>{t.simples.titulo}</h2>
        </div>
        <div className={styles["simple-grid"]}>
          {t.simples.cards.map((f, i) => (
            <div className={styles["s-card"]} key={f.t}>
              <svg viewBox="0 0 24 24">{SIMPLE_ICONS[i]}</svg>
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
            <span className={styles.eyebrow}>{t.seguranca.eyebrow}</span>
            <h2 style={{ fontSize: "clamp(1.5rem,3vw,2.1rem)", marginTop: "10px" }}>{t.seguranca.titulo}</h2>
          </div>
          <div className={styles["sec-grid"]}>
            {t.seguranca.cards.map((c, i) => (
              <div className={styles["sec-card"]} key={c.t}>
                <svg viewBox="0 0 24 24">{SECURITY_ICONS[i]}</svg>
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
          <h2>{t.comparacao.titulo}</h2>
          <p>{t.comparacao.texto}</p>
        </div>
        <div className={styles["compare-cols"]}>
          <div className={`${styles["compare-colhead"]} ${styles.no}`}>{t.comparacao.sem}</div>
          <div className={`${styles["compare-colhead"]} ${styles.yes}`}>{t.comparacao.com}</div>
          {t.comparacao.linhas.map((row) => (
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
          <span className={styles.eyebrow}>{t.planos.eyebrow}</span>
          <h2 style={{ fontSize: "clamp(1.5rem,3vw,2.1rem)", marginTop: "10px", fontWeight: 800 }}>{t.planos.titulo}</h2>
          <p>{t.planos.texto}</p>
        </div>
        <PricingCards conta={conta} />
      </section>

      {/* ===== ACCESS ===== */}
      <section className={styles.wrap}>
        <div className={styles["access-card"]}>
          <div>
            <h3>{t.acesso.titulo}</h3>
            <p>{t.acesso.texto}</p>
            <a href="#contato" className={styles.btn} style={{ marginTop: "20px" }}>
              {t.hero.ctaEspecialista}
            </a>
          </div>
          <div className={styles["access-visual"]}>
            {/* eslint-disable-next-line @next/next/no-img-element -- marca fixa, mesmo padrão já usado no resto do site */}
            <img src="/althea-banner.png" alt="Althea Strategy" width={1470} height={480} />
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}

export function SiteFooter() {
  const { rodape: t, nav } = useT().site;
  return (
    <footer id="faq">
      <div className={styles.wrap}>
        <div className={styles["foot-top"]}>
          <div className={styles["foot-brand"]}>
            <Logo variant="white" />
            <p>{t.marca}</p>
          </div>
          <div>
            <h5>{t.produto}</h5>
            <div className={styles.flinks}>
              <a href="/#produto">{t.motor}</a>
              <a href="/#metodologia">{nav.metodologia}</a>
              <a href="/#seguranca">{nav.seguranca}</a>
            </div>
          </div>
          <div>
            <h5>{t.empresa}</h5>
            <div className={styles.flinks}>
              <a href="#">{t.sobre}</a>
              <a href="#">FECAP</a>
              <a href="/#contato">{t.contato}</a>
            </div>
          </div>
          <div>
            <h5>{t.suporte}</h5>
            <div className={styles.flinks}>
              <a href={`mailto:${EMAIL}`}>{t.faleConosco}</a>
              <a href={WHATSAPP} target="_blank" rel="noopener noreferrer">
                WhatsApp
              </a>
            </div>
          </div>
        </div>
        <div className={styles["foot-bottom"]}>
          © {new Date().getFullYear()} Althea. {t.direitos}
          {" · "}
          <Link href="/privacidade" style={{ color: "rgba(255,255,255,0.65)", textDecoration: "underline" }}>
            {t.privacidade}
          </Link>
          {" · "}
          <Link href="/lgpd" style={{ color: "rgba(255,255,255,0.65)", textDecoration: "underline" }}>
            {t.lgpd}
          </Link>
        </div>
      </div>
    </footer>
  );
}
