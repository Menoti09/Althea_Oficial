import { redirect } from "next/navigation";
import { Sidebar } from "@/components/dashboard/sidebar";
import { ChatWidget } from "@/components/chat/chat-widget";
import { getAuthUser, getClinicaId, getAssinaturaStatus } from "@/lib/auth/get-clinica";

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

  const assinatura = await getAssinaturaStatus();
  if (!assinatura.acessoLiberado) {
    redirect("/assinar");
  }

  return (
    <div className="min-h-screen">
      <Sidebar
        planoProfissional={assinatura.planoEfetivo === "profissional"}
        emTrial={assinatura.emTrial && assinatura.statusAssinatura !== "ativa"}
        trialTerminaEm={assinatura.trialTerminaEm}
      />
      <main className="min-h-screen bg-surface px-4 pb-24 pt-[72px] md:ml-[248px] md:px-8 md:py-6">
        {children}
      </main>
      <ChatWidget liberado={assinatura.planoEfetivo === "profissional"} />
    </div>
  );
}
