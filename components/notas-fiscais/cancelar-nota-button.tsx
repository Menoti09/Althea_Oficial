"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { cancelarNotaFiscal } from "@/app/(dashboard)/notas-fiscais/actions";

export function CancelarNotaButton({ id }: { id: string }) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleClick() {
    if (!confirm("Cancelar esse registro de nota?")) return;

    setIsSubmitting(true);
    const result = await cancelarNotaFiscal(id);
    setIsSubmitting(false);

    if (result.error) {
      alert(`Erro: ${result.error}`);
      return;
    }

    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={isSubmitting}
      className="text-xs font-medium text-neutral-400 hover:text-red disabled:opacity-50"
    >
      Cancelar
    </button>
  );
}
