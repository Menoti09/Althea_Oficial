"use client";

import Link from "next/link";
import { Logo } from "@/components/site/logo";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { useT } from "@/components/i18n/i18n-provider";
import styles from "@/app/page.module.css";

/** Cabeçalho das páginas internas do site (/planos, /privacidade). */
export function SiteHeader() {
  const t = useT().site.nav;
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
          <Link href="/login" className={styles["nav-login"]}>
            {t.entrar}
          </Link>
          <Link href="/cadastro" className={styles.btn}>
            {t.criarConta}
          </Link>
        </div>
      </nav>
    </div>
  );
}
