"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Plus, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatLongDate } from "@/lib/format";
import { useLocale, useT, useTraduzErro } from "@/components/i18n/i18n-provider";
import { AGENDAMENTO_STATUS_OPTIONS } from "@/lib/agenda/status";
import { createAgendamento } from "@/app/(dashboard)/agenda/actions";
import {
  precoParaPaciente,
  type AgendamentoStatus,
  type PacienteOption,
  type ProcedimentoOption,
} from "@/types/agendamento";

interface NewAgendamentoButtonProps {
  pacientes: PacienteOption[];
  procedimentos: ProcedimentoOption[];
  /** Status pré-selecionado (ex.: coluna do kanban de onde o botão foi aberto). */
  defaultStatus?: AgendamentoStatus;
  /** Dia travado ("YYYY-MM-DD") — quando informado, o modal só pede o horário. */
  lockedDate?: string;
  /** Texto do botão-gatilho. Sem isso, renderiza só o ícone (uso compacto no kanban). */
  label?: string;
}

function formatValorInput(valor: number): string {
  return valor.toFixed(2).replace(".", ",");
}

export function NewAgendamentoButton({
  pacientes,
  procedimentos,
  defaultStatus = "agendado",
  lockedDate,
  label,
}: NewAgendamentoButtonProps) {
  const t = useT().agenda;
  const locale = useLocale();
  const tr = useTraduzErro();
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);

  const [pacienteQuery, setPacienteQuery] = useState("");
  const [pacienteId, setPacienteId] = useState<string | null>(null);
  const [isPacienteDropdownOpen, setIsPacienteDropdownOpen] = useState(false);

  const [procedimentoId, setProcedimentoId] = useState("");
  const [dataHora, setDataHora] = useState("");
  const [horario, setHorario] = useState("");
  const [status, setStatus] = useState<AgendamentoStatus>(defaultStatus);
  const [valor, setValor] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const filteredPacientes = useMemo(() => {
    const query = pacienteQuery.trim().toLowerCase();
    if (!query) return pacientes;
    return pacientes.filter((paciente) =>
      paciente.nome.toLowerCase().includes(query)
    );
  }, [pacientes, pacienteQuery]);

  function resetForm() {
    setPacienteQuery("");
    setPacienteId(null);
    setProcedimentoId("");
    setDataHora("");
    setHorario("");
    setStatus(defaultStatus);
    setValor("");
    setError(null);
    setAviso(null);
  }

  function handleClose() {
    setIsOpen(false);
    resetForm();
  }

  function handleSelectPaciente(paciente: PacienteOption) {
    setPacienteId(paciente.id);
    setPacienteQuery(paciente.nome);
    setIsPacienteDropdownOpen(false);
    const procedimento = procedimentos.find((item) => item.id === procedimentoId);
    if (procedimento) {
      setValor(formatValorInput(precoParaPaciente(procedimento, paciente)));
    }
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
      setError(tr("Selecione um paciente da lista."));
      return;
    }

    let resolvedDataHora: string;
    if (lockedDate) {
      if (!horario) {
        setError(tr("Informe o horário do agendamento."));
        return;
      }
      resolvedDataHora = `${lockedDate}T${horario}:00`;
    } else {
      if (!dataHora) {
        setError(tr("Informe a data e hora do agendamento."));
        return;
      }
      resolvedDataHora = dataHora;
    }

    let valorCobrado: number | null = null;
    if (valor.trim()) {
      const valorNumerico = Number(valor.replace(",", "."));
      if (!Number.isFinite(valorNumerico) || valorNumerico < 0) {
        setError(tr("Informe um valor válido."));
        return;
      }
      valorCobrado = valorNumerico;
    }

    setIsSubmitting(true);

    const result = await createAgendamento({
      pacienteId,
      procedimentoId: procedimentoId || null,
      dataHora: resolvedDataHora,
      status,
      valorCobrado,
    });

    setIsSubmitting(false);

    if (result.error) {
      setError(result.error);
      return;
    }

    router.refresh();

    // Com aviso, deixa o modal aberto mostrando o texto em vez de fechar
    // na hora — senão o usuário nunca chega a ler que precisa lançar a
    // receita manualmente.
    if (result.aviso) {
      setAviso(result.aviso);
      return;
    }

    handleClose();
  }

  return (
    <>
      {label ? (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="flex items-center gap-1.5 rounded-lg bg-green px-3 py-1.5 text-xs font-medium text-white transition-opacity hover:opacity-90"
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={2} />
          {label}
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label={t.novo}
          className="flex items-center justify-center rounded-md p-1 text-neutral-500 transition-colors hover:bg-white hover:text-navy"
        >
          <Plus className="h-4 w-4" strokeWidth={2.5} />
        </button>
      )}

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="absolute inset-0" onClick={handleClose} aria-hidden="true" />

          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="new-agendamento-title"
            className="relative max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-xl bg-white p-5 shadow-lg sm:p-6"
          >
            <div className="mb-5 flex items-center justify-between">
              <h2
                id="new-agendamento-title"
                className="text-lg font-semibold text-navy"
              >
                {t.novo}
              </h2>
              <button
                type="button"
                onClick={handleClose}
                className="rounded-md p-1 text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-neutral-600"
                aria-label={t.fechar}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              {lockedDate && (
                <div className="flex flex-col gap-1.5">
                  <span className="text-sm font-medium text-navy">{t.dia}</span>
                  <div className="rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 text-sm text-neutral-500">
                    {formatLongDate(lockedDate, locale)}
                  </div>
                </div>
              )}

              <div className="relative flex flex-col gap-1.5">
                <label htmlFor="paciente" className="text-sm font-medium text-navy">
                  {t.paciente}
                </label>
                <input
                  id="paciente"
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
                  onBlur={() =>
                    setTimeout(() => setIsPacienteDropdownOpen(false), 150)
                  }
                  className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                  placeholder={t.buscarPaciente}
                />

                {isPacienteDropdownOpen && (
                  <ul className="absolute top-full z-10 mt-1 max-h-48 w-full overflow-y-auto rounded-lg border border-neutral-200 bg-white py-1 shadow-lg">
                    {filteredPacientes.length === 0 ? (
                      <li className="px-3 py-2 text-sm text-neutral-400">
                        {t.nenhumPaciente}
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
                <label
                  htmlFor="procedimento"
                  className="text-sm font-medium text-navy"
                >
                  {t.procedimento}
                </label>
                <select
                  id="procedimento"
                  value={procedimentoId}
                  onChange={(event) => handleSelectProcedimento(event.target.value)}
                  className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                >
                  <option value="">{t.nenhum}</option>
                  {procedimentos.map((procedimento) => (
                    <option key={procedimento.id} value={procedimento.id}>
                      {procedimento.nome}
                    </option>
                  ))}
                </select>
              </div>

              {lockedDate ? (
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="horario" className="text-sm font-medium text-navy">
                    {t.horario}
                  </label>
                  <input
                    id="horario"
                    type="time"
                    required
                    value={horario}
                    onChange={(event) => setHorario(event.target.value)}
                    className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                  />
                </div>
              ) : (
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="dataHora" className="text-sm font-medium text-navy">
                    {t.dataHora}
                  </label>
                  <input
                    id="dataHora"
                    type="datetime-local"
                    required
                    value={dataHora}
                    onChange={(event) => setDataHora(event.target.value)}
                    className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="status"
                    className="text-sm font-medium text-navy"
                  >
                    {t.statusLabel}
                  </label>
                  <select
                    id="status"
                    required
                    value={status}
                    onChange={(event) =>
                      setStatus(event.target.value as AgendamentoStatus)
                    }
                    className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                  >
                    {AGENDAMENTO_STATUS_OPTIONS.map((item) => (
                      <option key={item} value={item}>
                        {t.status[item]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="valor" className="text-sm font-medium text-navy">
                    {t.valorCobrado}
                  </label>
                  <input
                    id="valor"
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
                  {t.fechar}
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="mt-1 rounded-lg bg-green px-3 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSubmitting ? t.salvando : t.confirmar}
                </button>
              )}
            </form>
          </div>
        </div>
      )}
    </>
  );
}
