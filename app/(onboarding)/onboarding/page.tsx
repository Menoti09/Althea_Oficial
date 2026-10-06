import { redirect } from "next/navigation";
import { CriarClinicaForm } from "@/components/onboarding/criar-clinica-form";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { createClient } from "@/lib/supabase/server";
import { getAuthUser, getClinicaId } from "@/lib/auth/get-clinica";
import { getMessages } from "@/lib/i18n/server";

interface OnboardingPageProps {
  searchParams: { ignorarConvite?: string };
}

/** Primeiro acesso de quem não tem clínica: o dono configura a dele. Quem tem
 *  convite pendente vai pra /convite (lá cria a senha e entra na equipe) — a
 *  não ser que tenha escolhido cadastrar a própria clínica. */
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

  if (searchParams.ignorarConvite !== "1") {
    // Sem a migration 022 a RPC não existe: segue só com a criação de clínica.
    const { data } = await createClient().rpc("meus_convites");
    if (Array.isArray(data) && data.length > 0) redirect("/convite");
  }

  const t = getMessages().auth.onboarding;

  return (
    <main className="flex min-h-screen items-center justify-center bg-surface px-4 py-10">
      <div className="fixed right-4 top-4 flex items-center gap-2">
        <ThemeToggle />
        <LanguageSwitcher />
      </div>
      <div className="w-full max-w-md glass-card rounded-2xl p-8 shadow-sm">
        <h1 className="text-2xl font-semibold text-ink">
          {t.titulo}
        </h1>
        <p className="mt-2 text-sm text-neutral-500">
          {t.subtitulo}
        </p>

        <CriarClinicaForm autoFocus />
      </div>
    </main>
  );
}
