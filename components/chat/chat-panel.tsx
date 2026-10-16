"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Send } from "lucide-react";
import { cn } from "@/lib/utils";
import { useT } from "@/components/i18n/i18n-provider";
import { AnaAvatar } from "./ana-avatar";

interface Mensagem {
  role: "user" | "assistant";
  content: string;
}

interface RespostaChat {
  resposta: string | null;
  erro: string | null;
  /** Vem quando a IA bateu o limite de perguntas por minuto. */
  tenteEmSegundos?: number;
}

/** Acima disso não vale segurar a pessoa esperando: mostra o aviso e ela tenta depois. */
const ESPERA_MAXIMA_SEGUNDOS = 60;

async function pedirResposta(historico: Mensagem[]): Promise<RespostaChat> {
  const response = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mensagens: historico }),
  });
  return response.json();
}

interface ChatPanelProps {
  /** Classes do container da lista de mensagens — controla a altura em cada contexto (widget flutuante vs card embutido). */
  listClassName?: string;
}

/**
 * Corpo do chat (lista de mensagens + input), sem chrome de janela —
 * reaproveitado tanto pelo widget flutuante (components/chat/chat-widget.tsx)
 * quanto pelo card embutido em /ia, cada um com seu próprio header/wrapper.
 */
export function ChatPanel({ listClassName }: ChatPanelProps) {
  const t = useT().shell.chat;
  const [mensagens, setMensagens] = useState<Mensagem[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aguardandoLimite, setAguardandoLimite] = useState<number | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [mensagens, isLoading]);

  async function enviarPergunta(pergunta: string) {
    const texto = pergunta.trim();
    if (!texto || isLoading) return;

    setError(null);
    const novoHistorico: Mensagem[] = [...mensagens, { role: "user", content: texto }];
    setMensagens(novoHistorico);
    setInput("");
    setIsLoading(true);

    try {
      let result = await pedirResposta(novoHistorico);

      // Limite por minuto da IA: espera o tempo que ela pediu e tenta mais uma vez.
      const espera = result.tenteEmSegundos;
      if (espera && espera <= ESPERA_MAXIMA_SEGUNDOS) {
        setAguardandoLimite(espera);
        await new Promise((resolve) => setTimeout(resolve, espera * 1000));
        setAguardandoLimite(null);
        result = await pedirResposta(novoHistorico);
      }

      if (!result.resposta) {
        setError(result.tenteEmSegundos ? t.limite(result.tenteEmSegundos) : result.erro ?? t.semResposta);
        setIsLoading(false);
        return;
      }

      setMensagens([...novoHistorico, { role: "assistant", content: result.resposta }]);
    } catch (err) {
      console.error("ChatPanel: falha ao chamar /api/chat", err);
      setError(t.falhaConexao);
    } finally {
      setIsLoading(false);
      setAguardandoLimite(null);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    enviarPergunta(input);
  }

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <div
        ref={listRef}
        className={cn("space-y-3 overflow-y-auto px-4 py-4", listClassName ?? "flex-1")}
      >
        {mensagens.length === 0 && (
          <div className="flex flex-col gap-2">
            <p className="text-sm text-neutral-500">
              {t.intro}
            </p>
            {t.sugestoes.map((sugestao) => (
              <button
                key={sugestao}
                type="button"
                onClick={() => enviarPergunta(sugestao)}
                className="rounded-lg border border-neutral-200 px-3 py-2 text-left text-sm text-ink transition-colors hover:border-green hover:bg-green/5"
              >
                {sugestao}
              </button>
            ))}
          </div>
        )}

        {mensagens.map((mensagem, index) =>
          mensagem.role === "user" ? (
            <div key={index} className="ml-auto max-w-[85%] rounded-xl bg-navy px-3 py-2 text-sm text-white">
              {mensagem.content}
            </div>
          ) : (
            <div key={index} className="flex max-w-[92%] items-end gap-2">
              <AnaAvatar className="h-6 w-6" />
              <div className="rounded-xl bg-neutral-100 px-3 py-2 text-sm text-ink">{mensagem.content}</div>
            </div>
          )
        )}

        {isLoading && (
          <div className="flex max-w-[92%] items-end gap-2">
            <AnaAvatar className="h-6 w-6" />
            <div className="rounded-xl bg-neutral-100 px-3 py-2 text-sm text-neutral-400">
              {aguardandoLimite ? t.aguardandoLimite(aguardandoLimite) : t.digitando}
            </div>
          </div>
        )}

        {error && (
          <p className="text-xs text-red" role="alert">
            {error}
          </p>
        )}
      </div>

      <form onSubmit={handleSubmit} className="flex items-center gap-2 border-t border-neutral-100 p-3">
        <input
          type="text"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder={t.placeholder}
          className="flex-1 rounded-lg border border-neutral-300 px-3 py-2 text-sm text-ink outline-none focus:border-green focus:ring-1 focus:ring-green"
        />
        <button
          type="submit"
          disabled={isLoading || !input.trim()}
          className="flex h-9 w-9 items-center justify-center rounded-lg bg-green text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          aria-label={t.enviar}
        >
          <Send className="h-4 w-4" strokeWidth={2.2} />
        </button>
      </form>
    </div>
  );
}
