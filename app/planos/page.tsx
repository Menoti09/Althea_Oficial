import type { Metadata } from "next";
import { Inter } from "next/font/google";
import Link from "next/link";
import { Logo } from "@/components/site/logo";
import { PricingCards } from "@/components/site/pricing-cards";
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

          <PricingCards />
        </div>
      </div>
    </div>
  );
}
