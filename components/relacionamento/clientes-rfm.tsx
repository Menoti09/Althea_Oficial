import Link from "next/link";
import { MessageCircle, Receipt, Repeat, ShieldAlert, Users, type LucideIcon } from "lucide-react";
import type { PacienteRfm, ResultadoRfm, SegmentoRfm } from "@/lib/relacionamento/rfm";
import { linkWhatsApp } from "@/lib/relacionamento/contato";
import { formatCurrency } from "@/lib/format";
import { getMessages } from "@/lib/i18n/server";
import { cn } from "@/lib/utils";

export interface PacienteContato {
  nome: string;
  telefone: string | null;
}

interface ClientesRfmProps {
  resultado: ResultadoRfm;
  pacientes: Record<string, PacienteContato>;
  /** Sem acesso a Pacientes, o nome não vira link pra ficha. */
  podeAbrirPaciente: boolean;
}

const TOM_SEGMENTO: Record<SegmentoRfm, string> = {
  campeoes: "tint-green",
  fieis: "tint-green",
  potenciais: "tint-blue",
  novos: "tint-blue",
  atencao: "tint-amber",
  emRisco: "tint-alert",
  hibernando: "tint-red",
};

function Indicador({
  rotulo,
  valor,
  detalhe,
  icon: Icon,
  tint,
}: {
  rotulo: string;
  valor: string;
  detalhe: string;
  icon: LucideIcon;
  tint: string;
}) {
  return (
    <div className={cn("glass-tint rounded-2xl p-5", tint)}>
      <div className="flex items-center justify-between">
        <span className="text-[13px] font-semibold text-neutral-600">{rotulo}</span>
        <div className="chip-tint flex h-10 w-10 items-center justify-center rounded-xl">
          <Icon className="h-[18px] w-[18px]" strokeWidth={2.2} />
        </div>
      </div>
      <p className="mt-2 text-[24px] font-extrabold tracking-tight text-ink tabular-nums">{valor}</p>
      <p className="mt-0.5 text-[11.5px] text-neutral-500">{detalhe}</p>
    </div>
  );
}

function TabelaPacientes({
  titulo,
  subtitulo,
  lista,
  pacientes,
  podeAbrirPaciente,
}: {
  titulo: string;
  subtitulo: string;
  lista: PacienteRfm[];
  pacientes: Record<string, PacienteContato>;
  podeAbrirPaciente: boolean;
}) {
  const t = getMessages().crm.clientes;

  return (
    <div className="glass-card overflow-hidden rounded-2xl shadow-panel">
      <div className="border-b border-neutral-100 px-5 py-4">
        <h2 className="text-[15px] font-extrabold text-ink">{titulo}</h2>
        <p className="mt-0.5 text-[12px] text-neutral-500">{subtitulo}</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-neutral-100 text-xs font-medium uppercase tracking-wide text-neutral-400">
              <th className="px-5 py-3">{t.colunas.paciente}</th>
              <th className="px-5 py-3">{t.colunas.ultima}</th>
              <th className="px-5 py-3 text-right">{t.colunas.visitas}</th>
              <th className="px-5 py-3 text-right">{t.colunas.valor}</th>
              <th className="px-5 py-3">{t.colunas.grupo}</th>
              <th className="px-3 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {lista.map((p, i) => {
              const contato = pacientes[p.pacienteId];
              const nome = contato?.nome ?? t.pacienteRemovido;
              const whatsapp = linkWhatsApp(contato?.telefone ?? null);
              return (
                <tr key={p.pacienteId}>
                  <td className="whitespace-nowrap px-5 py-3 font-medium text-ink">
                    <span className="mr-1.5 inline-block w-5 text-[11px] font-bold text-neutral-400 tabular-nums">{i + 1}</span>
                    {podeAbrirPaciente && contato ? (
                      <Link href={`/pacientes/${p.pacienteId}`} className="hover:underline">
                        {nome}
                      </Link>
                    ) : (
                      nome
                    )}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3 text-neutral-500">{t.diasAtras(p.diasDesdeUltima)}</td>
                  <td className="px-5 py-3 text-right tabular-nums text-neutral-700">{p.visitas}</td>
                  <td className="whitespace-nowrap px-5 py-3 text-right font-semibold text-green-ink tabular-nums">
                    {formatCurrency(p.valor)}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3">
                    <span
                      className={cn(
                        "chip-tint rounded-full px-2.5 py-0.5 text-[11px] font-bold",
                        TOM_SEGMENTO[p.segmento]
                      )}
                    >
                      {t.grupos[p.segmento].nome}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-right">
                    {whatsapp && (
                      <a
                        href={whatsapp}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={t.whatsapp(nome)}
                        title={t.whatsapp(nome)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-green-ink transition-colors hover:bg-green/10"
                      >
                        <MessageCircle className="h-4 w-4" strokeWidth={2.2} />
                      </a>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function ClientesRfm({ resultado, pacientes, podeAbrirPaciente }: ClientesRfmProps) {
  const t = getMessages().crm.clientes;
  const emRisco = resultado.segmentos.find((s) => s.segmento === "emRisco");
  const total = resultado.pacientes.length;

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Indicador
          rotulo={t.ativos}
          valor={String(resultado.ativos)}
          detalhe={t.ativosSub(total)}
          icon={Users}
          tint="tint-green"
        />
        <Indicador
          rotulo={t.retorno}
          valor={resultado.taxaRetorno === null ? "—" : `${resultado.taxaRetorno.toFixed(0)}%`}
          detalhe={t.retornoSub}
          icon={Repeat}
          tint="tint-blue"
        />
        <Indicador
          rotulo={t.ticket}
          valor={resultado.ticketMedio === null ? "—" : formatCurrency(resultado.ticketMedio)}
          detalhe={t.ticketSub}
          icon={Receipt}
          tint="tint-amber"
        />
        <Indicador
          rotulo={t.emRisco}
          valor={formatCurrency(emRisco?.valor ?? 0)}
          detalhe={t.emRiscoSub(emRisco?.pacientes ?? 0)}
          icon={ShieldAlert}
          tint="tint-alert"
        />
      </div>

      <div className="glass-card rounded-2xl p-5 shadow-panel">
        <h2 className="text-[15px] font-extrabold text-ink">{t.gruposTitulo}</h2>
        <p className="mt-0.5 text-[12px] text-neutral-500">{t.comoLer}</p>
        <ul className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 2xl:grid-cols-3">
          {resultado.segmentos.map((s) => {
            const texto = t.grupos[s.segmento];
            return (
              <li
                key={s.segmento}
                className={cn("glass-tint flex flex-col gap-1.5 rounded-xl p-4", TOM_SEGMENTO[s.segmento])}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[14px] font-extrabold text-ink">{texto.nome}</span>
                  <span className="chip-tint rounded-full px-2.5 py-0.5 text-[11px] font-bold tabular-nums">
                    {t.pacientes(s.pacientes)}
                  </span>
                </div>
                <p className="text-[12.5px] text-neutral-600">{texto.descricao}</p>
                <p className="text-[12.5px] text-neutral-700">
                  <b>{t.acao}</b> {texto.acao}
                </p>
                <p className="mt-auto pt-1 text-[12px] text-neutral-500">
                  <b className="tabular-nums">{formatCurrency(s.valor)}</b> {t.valorGrupo}
                </p>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="grid grid-cols-1 gap-5 2xl:grid-cols-2">
        <TabelaPacientes
          titulo={t.melhoresTitulo}
          subtitulo={t.melhoresSub}
          lista={resultado.melhores}
          pacientes={pacientes}
          podeAbrirPaciente={podeAbrirPaciente}
        />
        {resultado.menores.length > 0 && (
          <TabelaPacientes
            titulo={t.menoresTitulo}
            subtitulo={t.menoresSub}
            lista={resultado.menores}
            pacientes={pacientes}
            podeAbrirPaciente={podeAbrirPaciente}
          />
        )}
      </div>
    </div>
  );
}
