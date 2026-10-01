import { Sparkles } from "lucide-react";
import { ChatPanel } from "@/components/chat/chat-panel";
import { UpsellScreen } from "@/components/planos/upsell-screen";
import { getMessages } from "@/lib/i18n/server";

interface IaChatCardProps {
  /** false quando a clínica está no plano Essencial (fora do trial) — o
   *  chat usa API paga por mensagem, então é exclusivo do Profissional. */
  liberado: boolean;
  /** Ocupa a altura da tela (módulo Chat). */
  tela?: boolean;
}

/** Versão embutida do chat de dúvidas, direto na área de IA — o mesmo chat
 *  também fica disponível como widget flutuante em qualquer tela
 *  (components/chat/chat-widget.tsx), esta é só outro ponto de acesso. */
export function IaChatCard({ liberado, tela = false }: IaChatCardProps) {
  const t = getMessages().dashboard.ia;
  if (!liberado) {
    return (
      <UpsellScreen
        icon={Sparkles}
        titulo={t.chatTitulo}
        descricao={t.chatUpsell}
      />
    );
  }

  return (
    <div className="flex flex-col overflow-hidden glass-card rounded-2xl shadow-panel">
      <div className="flex items-center gap-2.5 border-b border-neutral-100 px-5 py-4">
        <div className="chip-tint tint-green flex h-9 w-9 items-center justify-center rounded-xl">
          <Sparkles className="h-4 w-4" strokeWidth={2.2} />
        </div>
        <div>
          <h2 className="text-[14.5px] font-extrabold text-ink">{t.chatTitulo}</h2>
          <p className="text-[11.5px] text-neutral-400">
            {t.chatSub}
          </p>
        </div>
      </div>

      <ChatPanel listClassName={tela ? "h-[calc(100dvh-330px)] min-h-[320px]" : "h-[380px]"} />
    </div>
  );
}
