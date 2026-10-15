"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";
import { useT } from "@/components/i18n/i18n-provider";
import { hrefModulo, localizar, moduloTravado } from "@/lib/navegacao";
import { podeAcessar, type Perfil } from "@/lib/permissoes";

/** Abas dos módulos da função atual (ex.: Financeiro > Lançamentos |
 *  Recebimentos | Tributário | Notas fiscais), no topo de cada tela — só
 *  os módulos que o perfil pode abrir. Com um único módulo, não mostra abas. */
export function ModuloTabs({
  planoProfissional,
  marketingLiberado,
  perfil,
}: {
  planoProfissional: boolean;
  marketingLiberado: boolean;
  perfil: Perfil;
}) {
  const t = useT().shell.nav;
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const atual = localizar(pathname, searchParams.get("modulo"));
  const modulos = atual ? atual.funcao.modulos.filter((modulo) => podeAcessar(perfil, modulo.chave)) : [];

  if (!atual || modulos.length < 2) return null;
  const nomeFuncao = t.funcoes[atual.funcao.chave];

  return (
    <div className="mb-5 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-neutral-400">{nomeFuncao}</p>
      <nav
        aria-label={t.modulosDe(nomeFuncao)}
        className="segmentado -mx-1 flex max-w-full gap-1 overflow-x-auto rounded-2xl p-1 sm:mx-0"
      >
        {modulos.map((modulo) => {
          const ativo = atual.modulo === modulo;
          return (
            <Link
              key={modulo.chave}
              href={hrefModulo(modulo)}
              aria-current={ativo ? "page" : undefined}
              className={cn(
                "flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-[13px] font-semibold transition-colors",
                ativo ? "segmento-ativo text-ink" : "text-neutral-500 hover:text-ink"
              )}
            >
              {ativo && <span className="h-1.5 w-1.5 rounded-full bg-green" />}
              {t.modulos[modulo.chave]}
              {moduloTravado(modulo, { planoProfissional, marketingLiberado }) && (
                <span className="rounded bg-amber/15 px-1 py-px text-[9px] font-bold tracking-wide text-amber">PRO</span>
              )}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
