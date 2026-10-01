"use client";

import { useState, type InputHTMLAttributes } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useT } from "@/components/i18n/i18n-provider";
import { cn } from "@/lib/utils";

type CampoSenhaProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type">;

/** Campo de senha com o botão de olho pra mostrar/ocultar o que foi digitado. */
export function CampoSenha({ className, ...props }: CampoSenhaProps) {
  const t = useT().auth.comum;
  const [visivel, setVisivel] = useState(false);
  const Icone = visivel ? EyeOff : Eye;

  return (
    <div className="relative">
      <input
        {...props}
        type={visivel ? "text" : "password"}
        className={cn(
          "w-full rounded-lg border border-neutral-300 py-2 pl-3 pr-10 text-sm text-ink outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green",
          className
        )}
      />
      <button
        type="button"
        onClick={() => setVisivel((v) => !v)}
        aria-label={visivel ? t.ocultarSenha : t.mostrarSenha}
        aria-pressed={visivel}
        title={visivel ? t.ocultarSenha : t.mostrarSenha}
        className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-lg text-neutral-400 transition-colors hover:text-ink focus-visible:text-ink focus-visible:outline-none"
      >
        <Icone className="h-4 w-4" strokeWidth={2} />
      </button>
    </div>
  );
}
