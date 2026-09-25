"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import { PLANOS } from "@/lib/planos/config";
import { useT } from "@/components/i18n/i18n-provider";
import styles from "@/app/page.module.css";

export function PricingCards() {
  const { site, planos } = useT();
  const t = site.planos;

  return (
    <div className={styles["pricing-grid"]}>
      <div className={`${styles["price-card"]} ${styles.free}`}>
        <h3>{t.gratis}</h3>
        <p className={styles["plan-desc"]}>{t.gratisDesc}</p>
        <p className={styles.price}>
          R$ 0<span>{t.gratisPeriodo}</span>
        </p>
        <ul>
          {t.gratisRecursos.map((recurso) => (
            <li key={recurso}>
              <Check /> {recurso}
            </li>
          ))}
        </ul>
        <Link href="/cadastro" className={styles.btn}>
          {t.comecarGratis}
        </Link>
      </div>

      {PLANOS.map((plano) => {
        const destaque = plano.id === "profissional";
        const texto = planos[plano.id];
        return (
          <div
            key={plano.id}
            className={`${styles["price-card"]}${destaque ? ` ${styles.featured}` : ""}`}
          >
            {destaque && <span className={styles.tag}>{t.maisEscolhido}</span>}
            <h3>{texto.nome}</h3>
            <p className={styles["plan-desc"]}>{texto.descricao}</p>
            <p className={styles.price}>
              R$ {plano.precoMensal}
              <span>{t.porMes}</span>
            </p>
            <ul>
              {texto.recursos.map((recurso) => (
                <li key={recurso}>
                  <Check /> {recurso}
                </li>
              ))}
            </ul>
            <Link href={`/cadastro?plano=${plano.id}`} className={styles.btn}>
              {t.testarAssinar}
            </Link>
          </div>
        );
      })}
    </div>
  );
}
