"use client";

import Link from "next/link";
import { Logo } from "@/components/site/logo";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { useT } from "@/components/i18n/i18n-provider";
import styles from "@/app/page.module.css";
import type { ContaResumo } from "@/lib/planos/conta";

/** Cabeçalho das páginas internas do site (/planos, /privacidade, /lgpd). */
export function SiteHeader({ conta = null }: { conta?: ContaResumo | null }) {
  const { nav: t, planos } = useT().site;
  return (
    <div className={styles.wrap}>
      <nav>
        <Link href="/">
          <Logo variant="navy" />
        </Link>
        <div className={styles["nav-right"]}>
          <span className={styles["nav-prefs"]}>
            <ThemeToggle />
            <LanguageSwitcher />
          </span>
          {conta ? (
            <Link href={conta.semClinica ? "/onboarding" : "/dashboard"} className={styles.btn}>
              {planos.irSistema}
            </Link>
          ) : (
            <>
              <Link href="/login" className={styles["nav-login"]}>
                {t.entrar}
              </Link>
              <Link href="/cadastro" className={styles.btn}>
                {t.criarConta}
              </Link>
            </>
          )}
        </div>
      </nav>
    </div>
  );
}
