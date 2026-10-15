import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Sidebar } from "@/components/dashboard/sidebar";
import { ChatWidget } from "@/components/chat/chat-widget";
import { ModuloTabs } from "@/components/dashboard/modulo-tabs";
import { getAuthUser, getClinicaId, getAssinaturaStatus, getPerfil } from "@/lib/auth/get-clinica";
import { podeAcessar } from "@/lib/permissoes";

export default async function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getAuthUser();

  if (!user) {
    redirect("/login");
  }

  let semClinica = false;
  try {
    await getClinicaId();
  } catch {
    semClinica = true;
  }
  if (semClinica) redirect("/onboarding");

  const [assinatura, perfil] = await Promise.all([getAssinaturaStatus(), getPerfil()]);
  if (!assinatura.acessoLiberado) {
    redirect("/assinar");
  }

  const planoProfissional = assinatura.planoEfetivo === "profissional";

  return (
    <div className="min-h-screen">
      <Suspense fallback={null}>
        <Sidebar
          planoProfissional={planoProfissional}
          marketingLiberado={assinatura.marketingLiberado}
          emTrial={assinatura.emTrial && assinatura.statusAssinatura !== "ativa"}
          trialTerminaEm={assinatura.trialTerminaEm}
          perfil={perfil}
        />
      </Suspense>
      <main className="app-bg min-h-screen px-4 pb-24 pt-[72px] md:ml-[248px] md:px-8 md:py-6 2xl:px-10">
        <Suspense fallback={null}>
          <ModuloTabs
            planoProfissional={planoProfissional}
            marketingLiberado={assinatura.marketingLiberado}
            perfil={perfil}
          />
        </Suspense>
        {children}
      </main>
      {podeAcessar(perfil, "chat") && <ChatWidget liberado={planoProfissional} />}
    </div>
  );
}
