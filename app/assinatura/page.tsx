import Link from "next/link";
import { redirect } from "next/navigation";
import { Check } from "lucide-react";
import { getAssinaturaStatus, getAuthUser, getClinicaId, getPerfil } from "@/lib/auth/get-clinica";
import { PLANOS, WHATSAPP_VENDAS, linkAssinarWhatsApp } from "@/lib/planos/config";
import { asaasConfigurado } from "@/lib/asaas/client";
import { getLocale, getMessages } from "@/lib/i18n/server";
import { formatLongDate } from "@/lib/format";
import { CheckoutForm } from "@/components/assinatura/checkout-form";
import { formatarCpfCnpj, tipoDocumento } from "@/lib/documento";
import { SincronizacaoAviso } from "@/components/assinatura/sincronizacao-aviso";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { ThemeToggle } from "@/components/theme/theme-toggle";

/** Checkout: fica fora do layout do dashboard de propósito — quem está com
 *  o acesso bloqueado (trial acabou, pagamento atrasado) precisa chegar aqui. */
export default async function AssinaturaPage({
  searchParams,
}: {
  searchParams: { plano?: string };
}) {
  const user = await getAuthUser();
  if (!user) redirect("/login");

  try {
    await getClinicaId();
  } catch {
    redirect("/onboarding");
  }
  // Checkout é coisa do gestor (o funcionário que cair aqui volta pro sistema).
  if ((await getPerfil()).papel !== "gestor") redirect("/dashboard");

  const plano = PLANOS.find((p) => p.id === searchParams.plano) ?? PLANOS[1];
  const documentoMetadata = user.user_metadata?.documento;
  const documentoDoCadastro =
    typeof documentoMetadata === "string" && tipoDocumento(documentoMetadata)
      ? formatarCpfCnpj(documentoMetadata)
      : "";
  const status = await getAssinaturaStatus();
  const { auth, planos } = getMessages();
  const t = auth.checkout;
  const locale = getLocale();
  const texto = planos[plano.id];
  const pago = status.statusAssinatura === "ativa";
  const jaAtivo = pago && status.planoPago === plano.id && status.planoEscolhido === plano.id;
  // Assinante trocando de plano, ou desistindo de uma troca já agendada.
  const avisoTroca =
    !pago || jaAtivo || !status.planoPago
      ? null
      : status.planoPago === plano.id
        ? status.planoEscolhido
          ? t.cancelarTroca(planos[status.planoEscolhido].nome, texto.nome)
          : null
        : t.trocaDePlano(planos[status.planoPago].nome, texto.nome);

  return (
    <div className="flex min-h-screen flex-col items-center bg-surface px-4 py-12">
      <div className="fixed right-4 top-4 flex items-center gap-2">
        <ThemeToggle />
        <LanguageSwitcher />
      </div>

      <div className="w-full max-w-md">
        <Link href="/dashboard" className="text-sm font-medium text-neutral-500 hover:text-ink">
          ← {t.voltarSistema}
        </Link>

        <div className="mt-4 glass-card rounded-2xl p-6 shadow-panel">
          <h1 className="text-xl font-extrabold tracking-tight text-ink">{t.escolha}</h1>

          <div className="mt-4 grid grid-cols-2 gap-3" role="radiogroup" aria-label={t.escolha}>
            {PLANOS.map((opcao) => {
              const selecionado = opcao.id === plano.id;
              return (
                <Link
                  key={opcao.id}
                  href={`/assinatura?plano=${opcao.id}`}
                  role="radio"
                  aria-checked={selecionado}
                  className={
                    selecionado
                      ? "rounded-xl border-2 border-green bg-green/5 p-3"
                      : "rounded-xl border border-neutral-300 p-3 hover:border-neutral-400"
                  }
                >
                  <span className="block text-sm font-semibold text-ink">{planos[opcao.id].nome}</span>
                  <span className="mt-1 block text-lg font-extrabold text-ink">
                    R$ {opcao.precoMensal}
                    <span className="text-xs font-normal text-neutral-400">{t.porMes}</span>
                  </span>
                </Link>
              );
            })}
          </div>

          <h2 className="mt-5 text-sm font-semibold text-ink">{t.titulo(texto.nome)}</h2>
          <ul className="mt-3 flex flex-col gap-2">
            {texto.recursos.map((recurso) => (
              <li key={recurso} className="flex items-start gap-2 text-sm text-ink">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-green-ink" strokeWidth={2.5} />
                {recurso}
              </li>
            ))}
          </ul>

          <div className="mt-5 border-t border-neutral-100 pt-5">
            {status.sincronizacao && (
              <div className="mb-4">
                <SincronizacaoAviso sincronizacao={status.sincronizacao} />
              </div>
            )}
            {status.statusAssinatura === "inadimplente" && (
              <p className="mb-4 rounded-lg bg-red/10 p-3 text-sm text-red">{t.atraso}</p>
            )}
            {status.emTrial && !pago && status.trialTerminaEm && (
              <p className="mb-4 rounded-lg bg-green/10 p-3 text-sm text-ink">
                {t.noTeste(formatLongDate(status.trialTerminaEm, locale))}
              </p>
            )}
            {avisoTroca && <p className="mb-4 rounded-lg bg-neutral-100 p-3 text-sm text-ink">{avisoTroca}</p>}

            {jaAtivo ? (
              <p className="text-sm font-medium text-green-ink">{t.ativa}</p>
            ) : asaasConfigurado() ? (
              <CheckoutForm plano={plano.id} documentoInicial={documentoDoCadastro} />
            ) : (
              <div className="flex flex-col gap-3">
                <p className="text-sm text-neutral-500">{t.indisponivel}</p>
                <a
                  href={linkAssinarWhatsApp(plano.nome)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg bg-green px-4 py-2.5 text-center text-sm font-medium text-white hover:opacity-90"
                >
                  {t.whatsapp}
                </a>
              </div>
            )}
          </div>
        </div>

        <a
          href={WHATSAPP_VENDAS}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 block text-center text-xs font-medium text-neutral-500 hover:text-ink"
        >
          {t.duvidas}
        </a>
      </div>
    </div>
  );
}
