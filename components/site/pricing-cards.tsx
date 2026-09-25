import Link from "next/link";
import { Check } from "lucide-react";
import { PLANOS } from "@/lib/planos/config";
import styles from "@/app/page.module.css";

export function PricingCards() {
  return (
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
            <Check /> Escolha o plano só quando o teste acabar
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
              Testar grátis e assinar depois
            </Link>
          </div>
        );
      })}
    </div>
  );
}
