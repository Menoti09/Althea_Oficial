"use client";

import { useMemo, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { monthNameBR } from "@/lib/format";
import { AgendaKanban } from "@/components/agenda/agenda-kanban";
import { AgendaDayPanel } from "@/components/agenda/agenda-day-panel";
import { NewAgendamentoButton } from "@/components/agenda/new-agendamento-button";
import { EmptyState } from "@/components/dashboard/empty-state";
import type {
  Agendamento,
  PacienteOption,
  ProcedimentoOption,
} from "@/types/agendamento";

interface AgendaBoardProps {
  agendamentos: Agendamento[];
  pacientes: PacienteOption[];
  procedimentos: ProcedimentoOption[];
}

const WEEKDAY_LABELS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function dayKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function AgendaBoard({
  agendamentos,
  pacientes,
  procedimentos,
}: AgendaBoardProps) {
  const today = useMemo(() => new Date(), []);
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  const agendamentosByDay = useMemo(() => {
    const map = new Map<string, Agendamento[]>();
    for (const agendamento of agendamentos) {
      const key = dayKey(new Date(agendamento.dataHora));
      const list = map.get(key) ?? [];
      list.push(agendamento);
      map.set(key, list);
    }
    for (const list of Array.from(map.values())) {
      list.sort((a, b) => a.dataHora.localeCompare(b.dataHora));
    }
    return map;
  }, [agendamentos]);

  const monthAgendamentos = useMemo(() => {
    return agendamentos.filter((agendamento) => {
      const date = new Date(agendamento.dataHora);
      return date.getFullYear() === viewYear && date.getMonth() === viewMonth;
    });
  }, [agendamentos, viewYear, viewMonth]);

  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const leadingBlanks = new Date(viewYear, viewMonth, 1).getDay();

  const cells: (number | null)[] = [
    ...Array.from({ length: leadingBlanks }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  function goToPrevMonth() {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((year) => year - 1);
    } else {
      setViewMonth((month) => month - 1);
    }
  }

  function goToNextMonth() {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((year) => year + 1);
    } else {
      setViewMonth((month) => month + 1);
    }
  }

  function handleDayClick(key: string) {
    setSelectedDay((current) => (current === key ? null : key));
  }

  const todayKey = dayKey(today);
  const isPanelOpen = selectedDay !== null;

  return (
    <div className="flex flex-col gap-4">
      <div
        className={cn(
          "grid grid-cols-1 gap-4",
          isPanelOpen && "lg:grid-cols-3"
        )}
      >
        <div
          className={cn(
            "rounded-2xl border border-neutral-200 bg-white shadow-panel transition-[padding]",
            isPanelOpen ? "p-3 lg:col-span-2" : "p-4"
          )}
        >
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-navy">
              {monthNameBR(viewMonth)} {viewYear}
            </h2>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={goToPrevMonth}
                aria-label="Mês anterior"
                className="rounded-md p-1 text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-navy"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={goToNextMonth}
                aria-label="Próximo mês"
                className="rounded-md p-1 text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-navy"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-neutral-400">
            {WEEKDAY_LABELS.map((label) => (
              <div key={label} className="py-0.5">
                {label}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {cells.map((day, index) => {
              if (day === null) {
                return <div key={`blank-${index}`} />;
              }

              const key = `${viewYear}-${pad(viewMonth + 1)}-${pad(day)}`;
              const count = agendamentosByDay.get(key)?.length ?? 0;
              const isToday = key === todayKey;
              const isSelected = key === selectedDay;

              return (
                <button
                  type="button"
                  key={key}
                  onClick={() => handleDayClick(key)}
                  className={cn(
                    "flex flex-col items-center justify-center gap-0.5 rounded-md text-sm transition-colors",
                    isPanelOpen ? "h-9" : "h-10",
                    isSelected
                      ? "bg-navy text-white"
                      : "text-navy hover:bg-neutral-100",
                    isToday && "font-semibold ring-2 ring-green"
                  )}
                >
                  {day}
                  <span className="flex h-2 items-center justify-center">
                    {count === 1 && (
                      <span
                        className={cn(
                          "h-1.5 w-1.5 rounded-full",
                          isSelected ? "bg-white" : "bg-green"
                        )}
                      />
                    )}
                    {count > 1 && (
                      <span
                        className={cn(
                          "text-[10px] font-semibold leading-none",
                          isSelected ? "text-white" : "text-green"
                        )}
                      >
                        {count}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {selectedDay && (
          <AgendaDayPanel
            day={selectedDay}
            agendamentos={agendamentosByDay.get(selectedDay) ?? []}
            pacientes={pacientes}
            procedimentos={procedimentos}
            onClose={() => setSelectedDay(null)}
          />
        )}
      </div>

      {monthAgendamentos.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="Nenhum agendamento neste período"
          description="Ao marcar um atendimento como realizado, a Althea gera o lançamento financeiro automaticamente."
          action={
            <NewAgendamentoButton
              pacientes={pacientes}
              procedimentos={procedimentos}
              label="Novo agendamento"
            />
          }
        />
      ) : (
        <AgendaKanban
          agendamentos={monthAgendamentos}
          pacientes={pacientes}
          procedimentos={procedimentos}
        />
      )}
    </div>
  );
}
