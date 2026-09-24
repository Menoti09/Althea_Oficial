import { Sparkles } from "lucide-react";
import { ChatPanel } from "@/components/chat/chat-panel";
import { UpsellScreen } from "@/components/planos/upsell-screen";

interface IaChatCardProps {
  /** false quando a clínica está no plano Essencial (fora do trial) — o
   *  chat usa API paga por mensagem, então é exclusivo do Profissional. */
  liberado: boolean;
}

/** Versão embutida do chat de dúvidas, direto na área de IA — o mesmo chat
 *  também fica disponível como widget flutuante em qualquer tela
 *  (components/chat/chat-widget.tsx), esta é só outro ponto de acesso. */
export function IaChatCard({ liberado }: IaChatCardProps) {
  if (!liberado) {
    return (
      <UpsellScreen
        icon={Sparkles}
        titulo="Converse com o assistente"
        descricao="Pergunte sobre a situação financeira da clínica, como usar o sistema, ou como seus números se comparam ao mercado."
      />
    );
  }

  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-panel">
      <div className="flex items-center gap-2.5 border-b border-neutral-100 px-5 py-4">
        <div className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-green/10">
          <Sparkles className="h-4 w-4 text-green-dark" strokeWidth={2.2} />
        </div>
        <div>
          <h2 className="text-[14.5px] font-extrabold text-navy">Converse com o assistente</h2>
          <p className="text-[11.5px] text-neutral-400">
            Pergunte sobre a situação financeira da clínica ou como usar o sistema
          </p>
        </div>
      </div>

      <ChatPanel listClassName="h-[380px]" />
    </div>
  );
}
