import { redirect } from "next/navigation";
import { AceitarConvite, type ConviteAberto } from "@/components/convite/aceitar-convite";
import { SairButton } from "@/components/assinar/sair-button";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { createClient } from "@/lib/supabase/server";
import { getAuthUser, getClinicaId } from "@/lib/auth/get-clinica";

/**
 * Destino do link do e-mail de convite. O /auth/callback já confirmou o
 * e-mail e abriu a sessão; aqui a pessoa cria a senha (se a conta nasceu do
 * convite) e entra na equipe, só com os módulos que o gestor liberou.
 */
export default async function ConvitePage() {
  const user = await getAuthUser();
  if (!user) redirect("/login?redirectTo=/convite");

  let temClinica = false;
  try {
    await getClinicaId();
    temClinica = true;
  } catch {
    // sem clínica ainda: é quem está chegando por convite
  }

  const supabase = createClient();
  const { data, error } = await supabase.rpc("meus_convites");
  if (error) console.error("convite: falha ao buscar convites", error);

  const convites: ConviteAberto[] = ((data ?? []) as { id: string; clinica_nome: string }[]).map((c) => ({
    id: c.id,
    clinicaNome: c.clinica_nome,
  }));
  // Convite cancelado ou já usado: segue pro sistema (ou pro cadastro normal,
  // quem ainda não tem clínica). Quem já tem clínica e tem convite pendente
  // fica aqui: se a clínica dele está vazia, aceitar_convite (migration 023)
  // move a conta pra clínica do gestor, com os dados dela.
  if (convites.length === 0) redirect(temClinica ? "/dashboard" : "/onboarding");

  const meta = user.user_metadata ?? {};
  // A conta criada pelo e-mail de convite nasce com senha aleatória: a pessoa
  // precisa criar a dela. Quem já tinha conta (senha própria) só confirma.
  const precisaSenha = typeof meta.convite_clinica === "string" && meta.senha_definida !== true;

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-surface px-4 py-10">
      <div className="fixed right-4 top-4 flex items-center gap-2">
        <ThemeToggle />
        <LanguageSwitcher />
      </div>
      <AceitarConvite
        convites={convites}
        email={user.email ?? ""}
        nomeInicial={typeof meta.full_name === "string" ? meta.full_name : ""}
        precisaSenha={precisaSenha}
      />
      <SairButton />
    </main>
  );
}
