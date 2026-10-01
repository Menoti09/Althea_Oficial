"use client";

import Link from "next/link";
import { useT } from "@/components/i18n/i18n-provider";

export interface ConvenioOpcao {
  id: string;
  nome: string;
}

interface ConvenioSelectProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  convenios: ConvenioOpcao[];
}

export function ConvenioSelect({ id, value, onChange, convenios }: ConvenioSelectProps) {
  const t = useT().pacientes.campos;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-ink">
        {t.convenio}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-lg border border-neutral-300 bg-card px-3 py-2 text-sm text-ink outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
      >
        <option value="">{t.particular}</option>
        {convenios.map((convenio) => (
          <option key={convenio.id} value={convenio.id}>
            {convenio.nome}
          </option>
        ))}
      </select>
      {convenios.length === 0 && (
        <p className="text-xs text-neutral-500">
          {t.semConvenios}{" "}
          <Link href="/configuracoes" className="font-medium text-green-ink hover:underline">
            {t.cadastrarConvenios}
          </Link>
        </p>
      )}
    </div>
  );
}
