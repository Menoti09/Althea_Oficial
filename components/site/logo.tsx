import styles from "@/app/page.module.css";

/** Logo da landing/site institucional — extraído de app/landing-page.tsx
 *  pra ser reaproveitado também em /planos, que usa o mesmo page.module.css.
 *  A versão navy troca pela branca no tema escuro (via CSS, sem JS). */
export function Logo({ variant, className }: { variant: "navy" | "white"; className?: string }) {
  return (
    <div className={`${styles.logo} ${className ?? ""}`}>
      {variant === "navy" ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element -- marca fixa, mesmo padrão já usado no resto do site */}
          <img src="/logo-navy.png" alt="Althea" className={styles.logoOnLight} />
          {/* eslint-disable-next-line @next/next/no-img-element -- idem */}
          <img src="/logo-white.png" alt="" className={styles.logoOnDark} />
        </>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element -- idem
        <img src="/logo-white.png" alt="Althea" />
      )}
      Althea
    </div>
  );
}
