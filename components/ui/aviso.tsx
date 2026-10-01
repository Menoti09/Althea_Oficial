import type { ReactNode } from "react";
import { AlertTriangle, Info } from "lucide-react";
import { cn } from "@/lib/utils";

interface AvisoProps {
  /** "critico" usa o vermelho forte de alerta; reservar para o que a
   *  clínica não pode deixar passar. */
  tom?: "critico" | "atencao";
  children: ReactNode;
  className?: string;
  role?: "alert" | "status";
}

export function Aviso({ tom = "critico", children, className, role }: AvisoProps) {
  const critico = tom === "critico";
  const Icon = critico ? AlertTriangle : Info;
  return (
    <div
      role={role}
      className={cn(
        "flex items-start gap-3 rounded-xl p-4 text-sm",
        critico ? "aviso-critico" : "border border-amber/40 bg-amber/[0.08]",
        className
      )}
    >
      <span
        className={cn(
          "chip-tint flex h-7 w-7 shrink-0 items-center justify-center rounded-lg",
          critico ? "tint-alert" : "tint-amber"
        )}
      >
        <Icon className="h-3.5 w-3.5" strokeWidth={2.6} />
      </span>
      <div className="min-w-0 flex-1 pt-0.5 text-ink">{children}</div>
    </div>
  );
}
