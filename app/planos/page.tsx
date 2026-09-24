import type { Metadata } from "next";
import { Inter } from "next/font/google";
import Link from "next/link";
import { Check } from "lucide-react";
import { Logo } from "@/components/site/logo";
import { PLANOS } from "@/lib/planos/config";
import styles from "@/app/page.module.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "Planos — Althea",
  description:
    "Teste a Althea de graça por 30 dias, sem cartão. Depois, escolha o plano Essencial ou Profissional.",
};

export default function PlanosPage() {
  return (
    <div className={inter.variable}>
      <div className={styles.siteRoot}>
        <div className={styles.wrap}>
          <nav>
            <Link href="/">
              <Logo variant="navy" />
            </Link>
            <div className={styles["nav-right"]}>
              <Link href="/login" style={{ fontSize: "14.5px", fontWeight: 500, color: "var(--ink-soft)" }}>
                Entrar
              </Link>
              <Link href="/cadastro" className={styles.btn}>
                Criar conta
              </Link>
            </div>
          </nav>
        </div>

        <div className={styles.wrap}>
          <div className={styles["pricing-hero"]}>
            <span className={styles.eyebrow}>Planos</span>
            <h1>Comece de graça. Continue no plano que fizer sentido pra sua clínica.</h1>
            <p>30 dias grátis, sem cartão de crédito. Depois, escolha o Essencial ou o Profissional — sem pegadinha, sem fidelidade.</p>
          </div>

          <div className={styles["pricing-grid"]}>
            <div className={`${styles["price-card"]} ${styles.free}`}>
              <h3>Grátis</h3>
              <p className={styles["plan-desc"]}>Experimente a Althea inteira por 30 dias.</p>
              <p className={styles.price}>
                R$ 0<span>/30 dias</span>
              </p>
              <ul>
                <li>
                  <Check /> Acesso completo — todos os módulos, sem limitação
                </li>
                <li>
                  <Check /> Sem cartão de crédito
                </li>
                <li>
                  <Check /> Cancele quando quiser
                </li>
              </ul>
              <Link href="/cadastro" className={styles.btn}>
                Começar grátis
              </Link>
            </div>

            {PLANOS.map((plano) => {
              const destaque = plano.id === "profissional";
              return (
                <div
                  key={plano.id}
                  className={`${styles["price-card"]}${destaque ? ` ${styles.featured}` : ""}`}
                >
                  {destaque && <span className={styles.tag}>Mais escolhido</span>}
                  <h3>{plano.nome}</h3>
                  <p className={styles["plan-desc"]}>{plano.descricao}</p>
                  <p className={styles.price}>
                    R$ {plano.precoMensal}
                    <span>/mês</span>
                  </p>
                  <ul>
                    {plano.recursos.map((recurso) => (
                      <li key={recurso}>
                        <Check /> {recurso}
                      </li>
                    ))}
                  </ul>
                  <Link href={`/cadastro?plano=${plano.id}`} className={styles.btn}>
                    Começar grátis, assinar depois
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
