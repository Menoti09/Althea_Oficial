import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { PricingCards } from "@/components/site/pricing-cards";
import { SiteHeader } from "@/components/site/site-header";
import { getMessages } from "@/lib/i18n/server";
import { getContaResumo } from "@/lib/planos/conta";
import styles from "@/app/page.module.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "Planos | Althea",
  description:
    "Teste a Althea gratuitamente por 30 dias, sem cartão. Depois, escolha o plano Essencial ou Profissional.",
};

export default async function PlanosPage() {
  const t = getMessages().site.planos;
  const conta = await getContaResumo();

  return (
    <div className={inter.variable}>
      <div className={styles.siteRoot}>
        <SiteHeader conta={conta} />

        <div className={styles.wrap}>
          <div className={styles["pricing-hero"]}>
            <span className={styles.eyebrow}>{t.eyebrow}</span>
            <h1>{t.paginaTitulo}</h1>
            <p>{t.paginaTexto}</p>
          </div>

          <PricingCards conta={conta} />
        </div>
      </div>
    </div>
  );
}
