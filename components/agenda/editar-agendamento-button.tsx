"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Pencil, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { AGENDAMENTO_STATUS_OPTIONS, STATUS_LABELS } from "@/lib/agenda/status";
import { updateAgendamento } from "@/app/(dashboard)/agenda/actions";
import {
  precoParaPaciente,
  type Agendamento,
  type AgendamentoStatus,
  type PacienteOption,
  type ProcedimentoOption,
} from "@/types/agendamento";

interface EditarAgendamentoButtonProps {
  agendamento: Agendamento;
  pacientes: PacienteOption[];
  procedimentos: ProcedimentoOption[];
}

function toDatetimeLocalValue(isoDateTime: string): string {
  const date = new Date(isoDateTime);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function formatValorInput(valor: number): string {
  return valor.toFixed(2).replace(".", ",");
}

export function EditarAgendamentoButton({
  agendamento,
  pacientes,
  procedimentos,
}: EditarAgendamentoButtonProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);

  const [pacienteQuery, setPacienteQuery] = useState(agendamento.pacienteNome);
  const [pacienteId, setPacienteId] = useState<string | null>(agendamento.pacienteId);
  const [isPacienteDropdownOpen, setIsPacienteDropdownOpen] = useState(false);

  const [procedimentoId, setProcedimentoId] = useState(agendamento.procedimentoId ?? "");
  const [dataHora, setDataHora] = useState(toDatetimeLocalValue(agendamento.dataHora));
  const [status, setStatus] = useState<AgendamentoStatus>(agendamento.status);
  const [valor, setValor] = useState(
    agendamento.valorCobrado !== null ? formatValorInput(agendamento.valorCobrado) : ""
  );
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const filteredPacientes = useMemo(() => {
    const query = pacienteQuery.trim().toLowerCase();
    if (!query) return pacientes;
    return pacientes.filter((paciente) => paciente.nome.toLowerCase().includes(query));
  }, [pacientes, pacienteQuery]);

  function abrir() {
    setPacienteQuery(agendamento.pacienteNome);
    setPacienteId(agendamento.pacienteId);
    setProcedimentoId(agendamento.procedimentoId ?? "");
    setDataHora(toDatetimeLocalValue(agendamento.dataHora));
    setStatus(agendamento.status);
    setValor(agendamento.valorCobrado !== null ? formatValorInput(agendamento.valorCobrado) : "");
    setError(null);
    setAviso(null);
    setIsOpen(true);
  }

  function handleClose() {
    setIsOpen(false);
  }

  function handleSelectPaciente(paciente: PacienteOption) {
    setPacienteId(paciente.id);
    setPacienteQuery(paciente.nome);
    setIsPacienteDropdownOpen(false);
  }

  function handleSelectProcedimento(id: string) {
    setProcedimentoId(id);
    const procedimento = procedimentos.find((item) => item.id === id);
    if (procedimento) {
      const paciente = pacientes.find((item) => item.id === pacienteId);
      setValor(formatValorInput(precoParaPaciente(procedimento, paciente)));
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!pacienteId) {
      setError("Selecione um paciente da lista.");
      return;
    }

    if (!dataHora) {
      setError("Informe a data e hora do agendamento.");
      return;
    }

    let valorCobrado: number | null = null;
    if (valor.trim()) {
      const valorNumerico = Number(valor.replace(",", "."));
      if (!Number.isFinite(valorNumerico) || valorNumerico < 0) {
        setError("Informe um valor válido.");
        return;
      }
      valorCobrado = valorNumerico;
    }

    setIsSubmitting(true);

    const result = await updateAgendamento(agendamento.id, {
      pacienteId,
      procedimentoId: procedimentoId || null,
      dataHora,
      status,
      valorCobrado,
    });

    setIsSubmitting(false);

    if (result.error) {
      setError(result.error);
      return;
    }

    router.refresh();

    if (result.aviso) {
      setAviso(result.aviso);
      return;
    }

    handleClose();
  }

  return (
    <>
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          abrir();
        }}
        aria-label={`Editar agendamento de ${agendamento.pacienteNome}`}
        className="flex items-center justify-center rounded-md p-1 text-neutral-400 transition-colors hover:bg-white hover:text-navy"
      >
        <Pencil className="h-3.5 w-3.5" strokeWidth={2} />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="absolute inset-0" onClick={handleClose} aria-hidden="true" />

          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="editar-agendamento-title"
            className="relative max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-xl bg-white p-5 shadow-lg sm:p-6"
          >
            <div className="mb-5 flex items-center justify-between">
              <h2 id="editar-agendamento-title" className="text-lg font-semibold text-navy">
                Editar agendamento
              </h2>
              <button
                type="button"
                onClick={handleClose}
                className="rounded-md p-1 text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-neutral-600"
                aria-label="Fechar"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div className="relative flex flex-col gap-1.5">
                <label htmlFor="edit-paciente" className="text-sm font-medium text-navy">
                  Paciente
                </label>
                <input
                  id="edit-paciente"
                  type="text"
                  autoComplete="off"
                  required
                  value={pacienteQuery}
                  onChange={(event) => {
                    setPacienteQuery(event.target.value);
                    setPacienteId(null);
                    setIsPacienteDropdownOpen(true);
                  }}
                  onFocus={() => setIsPacienteDropdownOpen(true)}
                  onBlur={() => setTimeout(() => setIsPacienteDropdownOpen(false), 150)}
                  className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                  placeholder="Buscar paciente..."
                />

                {isPacienteDropdownOpen && (
                  <ul className="absolute top-full z-10 mt-1 max-h-48 w-full overflow-y-auto rounded-lg border border-neutral-200 bg-white py-1 shadow-lg">
                    {filteredPacientes.length === 0 ? (
                      <li className="px-3 py-2 text-sm text-neutral-400">
                        Nenhum paciente encontrado.
                      </li>
                    ) : (
                      filteredPacientes.map((paciente) => (
                        <li key={paciente.id}>
                          <button
                            type="button"
                            onClick={() => handleSelectPaciente(paciente)}
                            className={cn(
                              "block w-full px-3 py-2 text-left text-sm text-navy hover:bg-neutral-100",
                              paciente.id === pacienteId && "bg-green/10"
                            )}
                          >
                            {paciente.nome}
                          </button>
                        </li>
                      ))
                    )}
                  </ul>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="edit-procedimento" className="text-sm font-medium text-navy">
                  Procedimento
                </label>
                <select
                  id="edit-procedimento"
                  value={procedimentoId}
                  onChange={(event) => handleSelectProcedimento(event.target.value)}
                  className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                >
                  <option value="">Nenhum</option>
                  {procedimentos.map((procedimento) => (
                    <option key={procedimento.id} value={procedimento.id}>
                      {procedimento.nome}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="edit-dataHora" className="text-sm font-medium text-navy">
                  Data e hora
                </label>
                <input
                  id="edit-dataHora"
                  type="datetime-local"
                  required
                  value={dataHora}
                  onChange={(event) => setDataHora(event.target.value)}
                  className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="edit-status" className="text-sm font-medium text-navy">
                    Status
                  </label>
                  <select
                    id="edit-status"
                    required
                    value={status}
                    onChange={(event) => setStatus(event.target.value as AgendamentoStatus)}
                    className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                  >
                    {AGENDAMENTO_STATUS_OPTIONS.map((item) => (
                      <option key={item} value={item}>
                        {STATUS_LABELS[item]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="edit-valor" className="text-sm font-medium text-navy">
                    Valor cobrado (R$)
                  </label>
                  <input
                    id="edit-valor"
                    type="text"
                    inputMode="decimal"
                    value={valor}
                    onChange={(event) => setValor(event.target.value)}
                    className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                    placeholder="0,00"
                  />
                </div>
              </div>

              {error && (
                <p className="text-sm text-red" role="alert">
                  {error}
                </p>
              )}
              {aviso && (
                <p className="text-sm text-amber" role="status">
                  {aviso}
                </p>
              )}

              {aviso ? (
                <button
                  type="button"
                  onClick={handleClose}
                  className="mt-1 rounded-lg bg-navy px-3 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90"
                >
                  Fechar
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="mt-1 rounded-lg bg-green px-3 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSubmitting ? "Salvando..." : "Salvar alterações"}
                </button>
              )}
            </form>
          </div>
        </div>
      )}
    </>
  );
}
