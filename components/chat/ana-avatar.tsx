import { cn } from "@/lib/utils";

/** Rosto da Ana (a IA da Althea), recortado em círculo. Usado no botão
 *  flutuante do chat, no cabeçalho do painel e ao lado das respostas. */
export function AnaAvatar({ className }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- imagem fixa e pequena, sem ganho com next/image
    <img
      src="/ana-avatar.webp"
      alt="Ana"
      width={256}
      height={256}
      className={cn("shrink-0 rounded-full object-cover", className)}
    />
  );
}
