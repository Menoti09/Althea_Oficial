import { redirect } from "next/navigation";
import { Sidebar } from "@/components/dashboard/sidebar";
import { createClient } from "@/lib/supabase/server";
import { getClinicaId } from "@/lib/auth/get-clinica";

export default async function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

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
      <main className="ml-[240px] min-h-screen bg-surface p-8">
        {children}
      </main>
    </div>
  );
}
