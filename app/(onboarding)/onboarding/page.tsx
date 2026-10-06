import { redirect } from "next/navigation";
import { CriarClinicaForm } from "@/components/onboarding/criar-clinica-form";
import { ConvitesPendentes, type ConviteRecebido } from "@/components/onboarding/convites-pendentes";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { createClient } from "@/lib/supabase/server";
import { getAuthUser, getClinicaId } from "@/lib/auth/get-clinica";
import { getMessages } from "@/lib/i18n/server";

/** Primeiro acesso: quem foi convidado por uma clínica vê o convite (e entra
 *  na equipe); quem é dono configura a própria clínica. */
export default async function OnboardingPage() {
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
  const supabase = createClient();
  // Sem a migration 022 a RPC não existe: segue só com a criação de clínica.
  const { data } = await supabase.rpc("meus_convites");
  const convites: ConviteRecebido[] = ((data ?? []) as { id: string; clinica_nome: string }[]).map((c) => ({
    id: c.id,
    clinicaNome: c.clinica_nome,
  }));

  return (
    <main className="flex min-h-screen items-center justify-center bg-surface px-4 py-10">
      <div className="fixed right-4 top-4 flex items-center gap-2">
        <ThemeToggle />
        <LanguageSwitcher />
      </div>
      <div className="w-full max-w-md glass-card rounded-2xl p-8 shadow-sm">
        {convites.length > 0 && (
          <div className="mb-8">
            <ConvitesPendentes convites={convites} />
            <p className="mt-6 text-sm text-neutral-500">{t.ouCriar}</p>
          </div>
        )}

        <h1 className="text-2xl font-semibold text-ink">
          {t.titulo}
        </h1>
        <p className="mt-2 text-sm text-neutral-500">
          {t.subtitulo}
        </p>

        <CriarClinicaForm autoFocus={convites.length === 0} />
      </div>
    </main>
  );
}
