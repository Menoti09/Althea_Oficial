import { redirect } from "next/navigation";
import { Check } from "lucide-react";
import { getAuthUser, getAssinaturaStatus } from "@/lib/auth/get-clinica";
import { PLANOS, linkAssinarWhatsApp } from "@/lib/planos/config";
import { SairButton } from "@/components/assinar/sair-button";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { getMessages } from "@/lib/i18n/server";

export default async function AssinarPage() {
  const user = await getAuthUser();
  if (!user) redirect("/login");

  const assinatura = await getAssinaturaStatus();
  // Só chega aqui de verdade se o acesso estiver bloqueado — se alguém
  // tentar acessar essa URL com acesso liberado, manda pro dashboard em
  // vez de mostrar um paywall que não faz sentido pra ela.
  if (assinatura.acessoLiberado) redirect("/dashboard");

  const { auth, planos } = getMessages();
  const t = auth.assinar;

  return (
    <div className="flex min-h-screen flex-col items-center bg-surface px-4 py-16">
      <div className="fixed right-4 top-4 flex items-center gap-2">
        <ThemeToggle />
        <LanguageSwitcher />
      </div>
      <div className="w-full max-w-3xl text-center">
        <h1 className="text-2xl font-extrabold tracking-tight text-ink">
          {t.titulo}
        </h1>
        <p className="mt-2 text-sm text-neutral-500">
          {t.texto}
        </p>

        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2">
          {PLANOS.map((plano) => (
            <div
              key={plano.id}
              className="flex flex-col rounded-2xl border border-neutral-200 bg-card p-6 text-left shadow-panel"
            >
              <h2 className="text-lg font-bold text-ink">{planos[plano.id].nome}</h2>
              <p className="mt-1 text-sm text-neutral-500">{planos[plano.id].descricao}</p>
              <p className="mt-4">
                <span className="text-2xl font-extrabold text-ink">
                  R$ {plano.precoMensal}
                </span>
                <span className="text-sm text-neutral-400">{t.porMes}</span>
              </p>

              <ul className="mt-4 flex flex-col gap-2">
                {planos[plano.id].recursos.map((recurso) => (
                  <li key={recurso} className="flex items-start gap-2 text-sm text-ink">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-green" strokeWidth={2.5} />
                    {recurso}
                  </li>
                ))}
              </ul>

              <a
                href={linkAssinarWhatsApp(plano.nome)}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 rounded-lg bg-green px-4 py-2 text-center text-sm font-medium text-white transition-opacity hover:opacity-90"
              >
                {t.assinar} {planos[plano.id].nome}
              </a>
            </div>
          ))}
        </div>

        <SairButton />
      </div>
    </div>
  );
}
