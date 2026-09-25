import { Fragment, type ReactNode } from "react";

/** "texto com **destaque**" -> texto com <b>destaque</b>. Mantém o negrito
 *  dentro da string traduzida em vez de quebrar a frase em pedaços. */
export function rich(texto: string): ReactNode {
  return texto.split("**").map((parte, i) =>
    i % 2 === 1 ? <b key={i}>{parte}</b> : <Fragment key={i}>{parte}</Fragment>
  );
}
