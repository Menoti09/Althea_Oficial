import Link from "next/link";
import { redirect } from "next/navigation";
import { CriarClinicaForm } from "@/components/onboarding/criar-clinica-form";
import { SairButton } from "@/components/assinar/sair-button";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { createClient } from "@/lib/supabase/server";
import { getAuthUser, getClinicaId } from "@/lib/auth/get-clinica";
import { migrationEquipePendente } from "@/lib/equipe/erros-rpc";
import { getMessages } from "@/lib/i18n/server";
import { rich } from "@/lib/i18n/rich";

interface OnboardingPageProps {
  searchParams: { ignorarConvite?: string };
}

/** Primeiro acesso de quem não tem clínica: o dono configura a dele. Quem tem
 *  convite pendente vai pra /convite (lá cria a senha e entra na equipe).
 *  Conta criada por convite NUNCA vê "criar clínica" — senão o funcionário
 *  abria uma empresa nova em vez de entrar na do gestor. A saída manual pra
 *  quem é dono de verdade é `?ignorarConvite=1`. */
export default async function OnboardingPage({ searchParams }: OnboardingPageProps) {
  const user = await getAuthUser();
  if (!user) redirect("/login");

  let temClinica = false;
  try {
    await getClinicaId();
    temClinica = true;
  } catch {
    // sem clínica ainda: é pra isso que essa tela existe
  }
  if (temClinica) redirect("/dashboard");

  const t = getMessages().auth.onboarding;
  const conviteClinica = user.user_metadata?.convite_clinica;
  const veioDeConvite = typeof conviteClinica === "string" && conviteClinica.length > 0;

  if (searchParams.ignorarConvite !== "1") {
    const { data, error } = await createClient().rpc("meus_convites");
    if (error && !migrationEquipePendente(error.code)) {
      console.error("onboarding: falha ao buscar convites", error);
    }
    if (Array.isArray(data) && data.length > 0) redirect("/convite");

    if (veioDeConvite) {
      const erroInesperado = error && !migrationEquipePendente(error.code) ? error.code ?? "?" : null;
      return (
        <Moldura>
          <h1 className="text-2xl font-semibold text-ink">{t.conviteInativoTitulo}</h1>
          <p className="mt-3 text-sm leading-relaxed text-neutral-600">
            {erroInesperado
              ? t.conviteInativoErro(erroInesperado)
              : rich(t.conviteInativoTexto(conviteClinica, user.email ?? ""))}
          </p>
          <div className="mt-6 flex flex-col items-center gap-1">
            <SairButton />
            <Link
              href="/onboarding?ignorarConvite=1"
              className="text-xs font-medium text-neutral-400 hover:text-ink"
            >
              {t.souDono}
            </Link>
          </div>
        </Moldura>
      );
    }
  }

  return (
    <Moldura>
      <h1 className="text-2xl font-semibold text-ink">
        {t.titulo}
      </h1>
      <p className="mt-2 text-sm text-neutral-500">
        {t.subtitulo}
      </p>

      <CriarClinicaForm autoFocus />
    </Moldura>
  );
}

function Moldura({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-surface px-4 py-10">
      <div className="fixed right-4 top-4 flex items-center gap-2">
        <ThemeToggle />
        <LanguageSwitcher />
      </div>
      <div className="w-full max-w-md glass-card rounded-2xl p-8 shadow-sm">{children}</div>
    </main>
  );
}
