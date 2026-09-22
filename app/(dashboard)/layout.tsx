import { redirect } from "next/navigation";
import { Sidebar } from "@/components/dashboard/sidebar";
import { ChatWidget } from "@/components/chat/chat-widget";
import { getAuthUser, getClinicaId } from "@/lib/auth/get-clinica";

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

  return (
    <div className="min-h-screen">
      <Sidebar />
      <main className="ml-[248px] min-h-screen bg-surface px-8 py-6">
        {children}
      </main>
      <ChatWidget />
    </div>
  );
}
