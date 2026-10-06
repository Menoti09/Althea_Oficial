import { redirect } from "next/navigation";
import { Lock } from "lucide-react";
import { EmptyState } from "@/components/dashboard/empty-state";
import { getPerfil } from "@/lib/auth/get-clinica";
import { rotaInicial } from "@/lib/permissoes";
import { getMessages } from "@/lib/i18n/server";

/** Pra onde vai o funcionário sem nenhum módulo liberado. Quem tem algum
 *  módulo é mandado pra ele (essa tela não é um beco sem saída). */
export default async function SemAcessoPage() {
  const t = getMessages().shell.semAcesso;
  const destino = rotaInicial(await getPerfil());
  if (destino) redirect(destino);

  return <EmptyState icon={Lock} title={t.titulo} description={t.texto} />;
}
