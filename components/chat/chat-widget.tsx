"use client";

import { useState } from "react";
import { MessageCircle, Sparkles, X } from "lucide-react";
import { ChatPanel } from "./chat-panel";

/** Widget flutuante presente em toda a área logada. O mesmo chat também
 *  aparece embutido em /ia (components/dashboard/ia-chat-card.tsx) — este
 *  widget continua existindo pra ficar acessível em qualquer tela. */
export function ChatWidget() {
  const [open, setOpen] = useState(false);

  return (
    <>
      {open && (
        <div className="fixed bottom-20 right-5 z-50 flex h-[480px] w-[360px] flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-panel-lg sm:bottom-24 sm:right-6">
          <div className="flex items-center justify-between bg-navy px-4 py-3">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-green/20">
                <Sparkles className="h-3.5 w-3.5 text-green" strokeWidth={2.2} />
              </div>
              <span className="text-sm font-semibold text-white">Assistente Althea</span>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-white/70 hover:text-white"
              aria-label="Fechar chat"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <ChatPanel />
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="fixed bottom-5 right-5 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-green text-white shadow-panel-lg transition-transform hover:scale-105 sm:bottom-6 sm:right-6"
        aria-label={open ? "Fechar chat" : "Abrir chat"}
      >
        {open ? <X className="h-5 w-5" /> : <MessageCircle className="h-5 w-5" />}
      </button>
    </>
  );
}
