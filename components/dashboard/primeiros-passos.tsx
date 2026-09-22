import Link from "next/link";
import { Check, Settings, Sparkles, Stethoscope, Wallet, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PrimeirosPassosStatus } from "@/types/dashboard";

interface Passo {
  numero: number;
  icon: LucideIcon;
  titulo: string;
  descricao: string;
  href: string;
  concluidoKey: keyof PrimeirosPassosStatus;
}

const PASSOS: Passo[] = [
  {
    numero: 1,
    icon: Settings,
    titulo: "Configure o custo fixo",
    descricao: "Aluguel, folha, contador e outras despesas fixas da clínica.",
    href: "/configuracoes",
    concluidoKey: "custoFixoConfigurado",
  },
  {
    numero: 2,
    icon: Stethoscope,
    titulo: "Cadastre procedimentos",
    descricao: "Preço, duração e custos de cada procedimento que a clínica realiza.",
    href: "/procedimentos",
    concluidoKey: "procedimentosCadastrados",
  },
  {
    numero: 3,
    icon: Wallet,
    titulo: "Registre lançamentos",
    descricao: "Receitas e despesas do dia a dia para começar a ver o financeiro real.",
    href: "/financeiro",
    concluidoKey: "lancamentosRegistrados",
  },
];

export function PrimeirosPassos({ status }: { status: PrimeirosPassosStatus }) {
  const concluidos = PASSOS.filter((passo) => status[passo.concluidoKey]).length;

  return (
    <div className="rounded-2xl border border-dashed border-neutral-300 bg-white px-6 py-10">
      <div className="mx-auto max-w-2xl text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-navy/5">
          <Sparkles className="h-6 w-6 text-navy" strokeWidth={1.75} />
        </div>
        <h2 className="mt-4 text-lg font-semibold text-navy">Bem-vindo à Althea</h2>
        <p className="mt-1 text-sm text-neutral-500">
          Sua clínica ainda não tem dados. Siga os passos abaixo para começar a ver receita,
          custo real e margem em tempo real.
        </p>
      </div>

      <div className="mx-auto mt-6 max-w-2xl">
        <div className="mb-3 flex items-center justify-between text-xs font-semibold text-neutral-400">
          <span>
            {concluidos} de {PASSOS.length} concluídos
          </span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-neutral-100">
          <div
            className="h-full rounded-full bg-green transition-[width] duration-500"
            style={{ width: `${(concluidos / PASSOS.length) * 100}%` }}
          />
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {PASSOS.map((passo) => {
            const concluido = status[passo.concluidoKey];

            return (
              <Link
                key={passo.numero}
                href={passo.href}
                className={cn(
                  "flex flex-col gap-2 rounded-lg border p-4 text-left transition-colors",
                  concluido
                    ? "border-green/25 bg-green/5 hover:border-green/40"
                    : "border-neutral-200 hover:border-green hover:bg-green/5"
                )}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                      concluido ? "bg-green text-white" : "bg-navy/5 text-navy"
                    )}
                  >
                    {concluido ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : passo.numero}
                  </span>
                  <passo.icon
                    className={cn("h-4 w-4", concluido ? "text-green-dark" : "text-green")}
                    strokeWidth={1.75}
                  />
                </div>
                <h3
                  className={cn(
                    "text-sm font-semibold",
                    concluido ? "text-neutral-500" : "text-navy"
                  )}
                >
                  {passo.titulo}
                </h3>
                {concluido ? (
                  <p className="text-xs font-semibold text-green-dark">Concluído</p>
                ) : (
                  <p className="text-xs text-neutral-500">{passo.descricao}</p>
                )}
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
