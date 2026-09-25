"use client";

import { useState } from "react";
import { MessageCircle, Sparkles, X } from "lucide-react";
import { ChatPanel } from "./chat-panel";
import { PLANOS, linkAssinarWhatsApp } from "@/lib/planos/config";
import { useT } from "@/components/i18n/i18n-provider";

interface ChatWidgetProps {
  /** false quando a clínica está no plano Essencial (fora do trial) — o
   *  chat usa API paga por mensagem, então é um dos recursos exclusivos
   *  do Profissional. */
  liberado: boolean;
}

/** Widget flutuante presente em toda a área logada. O mesmo chat também
 *  aparece embutido em /ia (components/dashboard/ia-chat-card.tsx) — este
 *  widget continua existindo pra ficar acessível em qualquer tela. */
export function ChatWidget({ liberado }: ChatWidgetProps) {
  const t = useT().shell;
  const [open, setOpen] = useState(false);
  const profissional = PLANOS.find((p) => p.id === "profissional")!;

  return (
    <>
      {open && (
        <div className="fixed bottom-[140px] right-4 z-50 flex h-[min(480px,calc(100dvh-220px))] w-[calc(100vw-2rem)] max-w-[360px] flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-panel-lg md:bottom-24 md:right-6 md:h-[480px]">
          <div className="flex items-center justify-between bg-navy px-4 py-3">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-green/20">
                <Sparkles className="h-3.5 w-3.5 text-green" strokeWidth={2.2} />
              </div>
              <span className="text-sm font-semibold text-white">{t.chat.titulo}</span>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-white/70 hover:text-white"
              aria-label={t.chat.fechar}
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {liberado ? (
            <ChatPanel />
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
              <p className="text-sm text-neutral-500">
                {t.chat.exclusivo}
              </p>
              <a
                href={linkAssinarWhatsApp(profissional.nome)}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg bg-green px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90"
              >
                {t.upsell.upgrade}
              </a>
            </div>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="fixed bottom-[76px] right-4 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-green text-white shadow-panel-lg transition-transform hover:scale-105 md:bottom-6 md:right-6 md:z-50 md:h-14 md:w-14"
        aria-label={open ? t.chat.fechar : t.chat.abrir}
      >
        {open ? <X className="h-5 w-5" /> : <MessageCircle className="h-5 w-5" />}
      </button>
    </>
  );
}
