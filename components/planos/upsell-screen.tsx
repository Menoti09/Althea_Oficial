import Link from "next/link";
import { Sparkles, type LucideIcon } from "lucide-react";
import { PLANOS } from "@/lib/planos/config";
import { getMessages } from "@/lib/i18n/server";

interface UpsellScreenProps {
  icon: LucideIcon;
  titulo: string;
  descricao: string;
  /** Aviso extra abaixo da descrição (ex.: módulo fora do teste grátis). */
  nota?: string;
}

/** Tela mostrada no lugar do conteúdo real quando o módulo é exclusivo do
 *  plano Profissional e a clínica está no Essencial (fora do trial), ou
 *  quando o módulo fica de fora do teste grátis (Marketing de
 *  relacionamento, só com o Profissional pago). O item
 *  continua visível no menu (com selo "PRO") — só o conteúdo é trocado por
 *  isso, nunca escondido nem meio-apagado. */
export function UpsellScreen({ icon: Icon, titulo, descricao, nota }: UpsellScreenProps) {
  const t = getMessages().shell.upsell;
  const profissional = PLANOS.find((p) => p.id === "profissional")!;

  return (
    <div className="flex flex-col items-center justify-center gap-4 rounded-2xl glass-card border-dashed px-6 py-16 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-ink/5">
        <Icon className="h-6 w-6 text-ink" strokeWidth={1.75} />
      </div>
      <div>
        <h2 className="text-lg font-semibold text-ink">{titulo}</h2>
        <p className="mt-1 max-w-sm text-sm text-neutral-500">{descricao}</p>
        {nota && <p className="mx-auto mt-3 max-w-sm text-sm font-medium text-ink">{nota}</p>}
      </div>

      <span className="flex items-center gap-1.5 rounded-full bg-amber/10 px-3 py-1 text-xs font-semibold text-amber">
        <Sparkles className="h-3 w-3" strokeWidth={2.2} />
        {t.disponivel}
      </span>

      <div className="mt-2 flex items-center gap-3">
        <Link
          href={`/assinatura?plano=${profissional.id}`}
          className="rounded-lg bg-green px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90"
        >
          {t.upgrade}
        </Link>
        <Link
          href="/planos"
          className="text-sm font-medium text-neutral-500 hover:text-ink"
        >
          {t.verPlanos}
        </Link>
      </div>
    </div>
  );
}
