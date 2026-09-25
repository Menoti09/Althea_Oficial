"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { OrcamentosTab } from "./abas/orcamentos-tab";
import { DebitosTab } from "./abas/debitos-tab";
import { TratamentosTab } from "./abas/tratamentos-tab";
import { DocumentosTab } from "./abas/documentos-tab";
import { EditarPacienteButton } from "./editar-paciente-button";
import type { ConvenioOpcao } from "./convenio-select";
import { deletePaciente } from "@/app/(dashboard)/pacientes/actions";
import type { ClinicaTipo } from "@/lib/auth/get-clinica";

interface Paciente {
  id: string;
  nome: string;
  cpf?: string;
  telefone?: string;
  email?: string;
  dataNascimento?: string;
  profissao?: string;
  convenioId?: string;
}

function formatarNascimento(dataNascimento?: string) {
  if (!dataNascimento) return null;
  const [ano, mes, dia] = dataNascimento.split("-");
  if (!ano || !mes || !dia) return null;
  return `${dia}/${mes}/${ano}`;
}

interface PacienteDetalheProps {
  paciente: Paciente;
  clinicaTipo: ClinicaTipo;
  convenios: ConvenioOpcao[];
}

type AbaPaciente = "orcamentos" | "debitos" | "tratamentos" | "documentos";

const ABAS: { key: AbaPaciente; label: string }[] = [
  { key: "orcamentos", label: "Orçamentos" },
  { key: "debitos", label: "Débitos" },
  { key: "tratamentos", label: "Tratamentos" },
  { key: "documentos", label: "Documentos" },
];

export function PacienteDetalhe({ paciente, clinicaTipo, convenios }: PacienteDetalheProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AbaPaciente>("orcamentos");
  const [isDeleting, setIsDeleting] = useState(false);

  const nascimentoFormatado = formatarNascimento(paciente.dataNascimento);
  const convenioNome = paciente.convenioId
    ? convenios.find((c) => c.id === paciente.convenioId)?.nome
    : null;

  const contato = [paciente.cpf, paciente.telefone, paciente.email]
    .filter((item) => item && item.trim())
    .join(" · ");

  const perfil = [
    { label: "Nascimento", valor: nascimentoFormatado },
    { label: "Profissão", valor: paciente.profissao || null },
    { label: "Convênio", valor: convenioNome ?? "Particular" },
  ];

  async function handleDelete() {
    if (!confirm(`Tem certeza que quer deletar ${paciente.nome}? Essa ação não pode ser desfeita.`)) {
      return;
    }

    setIsDeleting(true);
    const result = await deletePaciente(paciente.id);
    setIsDeleting(false);

    if (result.error) {
      alert(`Erro: ${result.error}`);
      return;
    }

    router.push("/pacientes");
  }

  return (
    <div className="flex flex-col gap-5">
      <Link
        href="/pacientes"
        className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-neutral-500 transition-colors hover:text-navy"
      >
        <ArrowLeft className="h-4 w-4" strokeWidth={2} />
        Pacientes
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-neutral-200 bg-white p-5 shadow-panel">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-navy">{paciente.nome}</h1>
          <p className="mt-1 break-words text-sm text-neutral-500">
            {contato || "Sem dados de contato cadastrados"}
          </p>
          <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
            {perfil.map((item) => (
              <div key={item.label}>
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-neutral-400">
                  {item.label}
                </dt>
                <dd className="text-sm font-medium text-navy">{item.valor || "—"}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="flex items-center gap-2">
          <EditarPacienteButton paciente={paciente} convenios={convenios} />
          <button
            type="button"
            onClick={handleDelete}
            disabled={isDeleting}
            className="flex items-center gap-2 rounded-lg border border-red/30 px-3 py-1.5 text-sm font-medium text-red transition-colors hover:bg-red/5 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Trash2 className="h-3.5 w-3.5" strokeWidth={2} />
            {isDeleting ? "Removendo..." : "Deletar"}
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-neutral-200 bg-white shadow-panel">
        <div className="flex gap-4 overflow-x-auto border-b border-neutral-100 px-4">
          {ABAS.map((aba) => (
            <button
              key={aba.key}
              type="button"
              onClick={() => setActiveTab(aba.key)}
              className={cn(
                "shrink-0 border-b-2 px-1 py-3 text-sm font-medium transition-colors",
                activeTab === aba.key
                  ? "border-green text-navy"
                  : "border-transparent text-neutral-400 hover:text-navy"
              )}
            >
              {aba.label}
            </button>
          ))}
        </div>

        <div className="p-4">
          {activeTab === "orcamentos" && <OrcamentosTab pacienteId={paciente.id} />}
          {activeTab === "debitos" && <DebitosTab pacienteId={paciente.id} />}
          {activeTab === "tratamentos" && (
            <TratamentosTab pacienteId={paciente.id} clinicaTipo={clinicaTipo} />
          )}
          {activeTab === "documentos" && <DocumentosTab pacienteId={paciente.id} />}
        </div>
      </div>
    </div>
  );
}
