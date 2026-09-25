"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import { PLANOS, linkAssinarWhatsApp } from "@/lib/planos/config";
import type { ContaResumo } from "@/lib/planos/conta";
import { useT } from "@/components/i18n/i18n-provider";
import styles from "@/app/page.module.css";

/** `conta` = quem já está logado: não faz sentido oferecer "comece grátis"
 *  de novo — o card grátis mostra o status do teste e os pagos viram "assinar". */
export function PricingCards({ conta = null }: { conta?: ContaResumo | null }) {
  const { site, planos } = useT();
  const t = site.planos;

  const acaoGratis = !conta ? (
    <Link href="/cadastro" className={styles.btn}>
      {t.comecarGratis}
    </Link>
  ) : conta.semClinica ? (
    <Link href="/onboarding" className={styles.btn}>
      {t.terminarCadastro}
    </Link>
  ) : (
    <Link href="/dashboard" className={styles.btn}>
      {t.irSistema}
    </Link>
  );

  return (
    <div className={styles["pricing-grid"]}>
      <div className={`${styles["price-card"]} ${styles.free}`}>
        <h3>{t.gratis}</h3>
        <p className={styles["plan-desc"]}>
          {conta?.emTrial ? t.noTeste(conta.diasRestantes) : t.gratisDesc}
        </p>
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
        {acaoGratis}
      </div>

      {PLANOS.map((plano) => {
        const destaque = plano.id === "profissional";
        const texto = planos[plano.id];
        const ehPlanoAtual = conta?.planoAtivo === plano.id;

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
            {!conta || conta.semClinica ? (
              <Link href={`/cadastro?plano=${plano.id}`} className={styles.btn}>
                {t.testarAssinar}
              </Link>
            ) : ehPlanoAtual ? (
              <Link href="/dashboard" className={styles.btn}>
                {t.planoAtual}
              </Link>
            ) : (
              <a
                href={linkAssinarWhatsApp(plano.nome)}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.btn}
              >
                {t.assinar(texto.nome)}
              </a>
            )}
          </div>
        );
      })}
    </div>
  );
}
