import styles from "@/app/page.module.css";

/** Logo da landing/site institucional — extraído de app/landing-page.tsx
 *  pra ser reaproveitado também em /planos, que usa o mesmo page.module.css. */
export function Logo({ variant, className }: { variant: "navy" | "white"; className?: string }) {
  return (
    <div className={`${styles.logo} ${className ?? ""}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- marca fixa, mesmo padrão já usado no resto do site */}
      <img src={variant === "navy" ? "/logo-navy.png" : "/logo-white.png"} alt="Althea" />
      Althea
    </div>
  );
}
