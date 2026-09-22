"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Send } from "lucide-react";
import { cn } from "@/lib/utils";

interface Mensagem {
  role: "user" | "assistant";
  content: string;
}

const SUGESTOES = [
  "Quanto lucrei esse mês?",
  "Onde estou perdendo dinheiro?",
  "Qual minha previsão de caixa?",
];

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
  const [mensagens, setMensagens] = useState<Mensagem[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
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
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mensagens: novoHistorico }),
      });
      const result: { resposta: string | null; erro: string | null } = await response.json();

      if (!result.resposta) {
        setError(result.erro ?? "Não foi possível responder agora.");
        setIsLoading(false);
        return;
      }

      setMensagens([...novoHistorico, { role: "assistant", content: result.resposta }]);
    } catch (err) {
      console.error("ChatPanel: falha ao chamar /api/chat", err);
      setError("Falha de conexão. Tente novamente.");
    } finally {
      setIsLoading(false);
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
              Pergunte sobre a situação financeira da sua clínica ou como usar o sistema.
            </p>
            {SUGESTOES.map((sugestao) => (
              <button
                key={sugestao}
                type="button"
                onClick={() => enviarPergunta(sugestao)}
                className="rounded-lg border border-neutral-200 px-3 py-2 text-left text-sm text-navy transition-colors hover:border-green hover:bg-green/5"
              >
                {sugestao}
              </button>
            ))}
          </div>
        )}

        {mensagens.map((mensagem, index) => (
          <div
            key={index}
            className={cn(
              "max-w-[85%] rounded-xl px-3 py-2 text-sm",
              mensagem.role === "user" ? "ml-auto bg-navy text-white" : "bg-neutral-100 text-navy"
            )}
          >
            {mensagem.content}
          </div>
        ))}

        {isLoading && (
          <div className="max-w-[85%] rounded-xl bg-neutral-100 px-3 py-2 text-sm text-neutral-400">
            Digitando...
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
          placeholder="Digite sua pergunta..."
          className="flex-1 rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none focus:border-green focus:ring-1 focus:ring-green"
        />
        <button
          type="submit"
          disabled={isLoading || !input.trim()}
          className="flex h-9 w-9 items-center justify-center rounded-lg bg-green text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          aria-label="Enviar"
        >
          <Send className="h-4 w-4" strokeWidth={2.2} />
        </button>
      </form>
    </div>
  );
}
