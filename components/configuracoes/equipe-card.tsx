"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Check, Mail, Trash2, UserCog } from "lucide-react";
import {
  atualizarAcessos,
  cancelarConvite,
  convidarFuncionario,
  reenviarConvite,
  removerMembro,
} from "@/app/(dashboard)/configuracoes/equipe-actions";
import { GRUPOS_LIBERAVEIS, type Papel } from "@/lib/permissoes";
import type { ChaveModulo } from "@/lib/navegacao";
import { useT } from "@/components/i18n/i18n-provider";
import { rich } from "@/lib/i18n/rich";
import { formatDateFromTimestampBR } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface MembroEquipe {
  id: string;
  nome: string;
  email: string;
  papel: Papel;
  /** null = acesso completo (gestor). */
  modulos: ChaveModulo[] | null;
  voce: boolean;
}

export interface ConvitePendente {
  id: string;
  email: string;
  nome: string | null;
  modulos: ChaveModulo[];
  createdAt: string;
}

interface EquipeCardProps {
  membros: MembroEquipe[];
  convites: ConvitePendente[];
  indisponivel: boolean;
}

const INPUT =
  "rounded-lg border border-neutral-300 px-3 py-2 text-sm text-ink outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green";
const BOTAO_VERDE =
  "rounded-lg bg-green px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60";
const BOTAO_NEUTRO =
  "rounded-lg border border-neutral-300 px-3 py-1.5 text-[13px] font-semibold text-neutral-600 transition-colors hover:border-neutral-400 hover:text-ink";

/** Reenvio do e-mail de um convite pendente, com o resultado ao lado do botão. */
function ReenviarConvite({ conviteId }: { conviteId: string }) {
  const t = useT().config.equipe;
  const [estado, setEstado] = useState<"parado" | "enviando" | "enviado">("parado");
  const [erro, setErro] = useState<string | null>(null);

  async function reenviar() {
    setErro(null);
    setEstado("enviando");
    const result = await reenviarConvite(conviteId);
    if (result.error) {
      setErro(result.error);
      setEstado("parado");
      return;
    }
    setEstado("enviado");
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={reenviar}
        disabled={estado === "enviando"}
        className={cn(BOTAO_NEUTRO, "inline-flex items-center gap-1.5 disabled:opacity-60")}
      >
        {estado === "enviado" ? <Check className="h-3.5 w-3.5 text-green-ink" /> : <Mail className="h-3.5 w-3.5" />}
        {estado === "enviando" ? t.reenviando : estado === "enviado" ? t.reenviado : t.reenviar}
      </button>
      {erro && (
        <p className="max-w-[260px] text-right text-[12px] text-red" role="alert">
          {erro}
        </p>
      )}
    </div>
  );
}

function SeletorModulos({
  idBase,
  selecionados,
  onChange,
}: {
  idBase: string;
  selecionados: ChaveModulo[];
  onChange: (modulos: ChaveModulo[]) => void;
}) {
  const { shell, config } = useT();
  const nav = shell.nav;
  const t = config.equipe;

  function alternar(modulo: ChaveModulo) {
    onChange(
      selecionados.includes(modulo) ? selecionados.filter((m) => m !== modulo) : [...selecionados, modulo]
    );
  }

  function alternarGrupo(modulos: ChaveModulo[]) {
    const todos = modulos.every((m) => selecionados.includes(m));
    onChange(
      todos
        ? selecionados.filter((m) => !modulos.includes(m))
        : [...selecionados, ...modulos.filter((m) => !selecionados.includes(m))]
    );
  }

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {GRUPOS_LIBERAVEIS.map((grupo) => {
        const todos = grupo.modulos.every((m) => selecionados.includes(m));
        const algum = grupo.modulos.some((m) => selecionados.includes(m));
        return (
          <fieldset key={grupo.funcao} className="rounded-xl border border-neutral-200 p-3">
            <legend className="sr-only">{nav.funcoes[grupo.funcao]}</legend>
            <div className="flex items-center justify-between gap-2">
              <span className={cn("text-[13px] font-bold", algum ? "text-ink" : "text-neutral-500")}>
                {nav.funcoes[grupo.funcao]}
              </span>
              {grupo.modulos.length > 1 && (
                <button
                  type="button"
                  onClick={() => alternarGrupo(grupo.modulos)}
                  aria-pressed={todos}
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[11px] font-bold transition-colors",
                    todos ? "bg-green/15 text-green-ink" : "bg-ink/[0.05] text-neutral-500 hover:text-ink"
                  )}
                >
                  {t.marcarTodos}
                </button>
              )}
            </div>
            <div className="mt-2 flex flex-col gap-1.5">
              {grupo.modulos.map((modulo) => {
                const id = `${idBase}-${modulo}`;
                return (
                  <label key={modulo} htmlFor={id} className="flex cursor-pointer items-center gap-2 text-[13px] text-neutral-700">
                    <input
                      id={id}
                      type="checkbox"
                      checked={selecionados.includes(modulo)}
                      onChange={() => alternar(modulo)}
                      className="h-4 w-4 accent-green"
                    />
                    {nav.modulos[modulo]}
                  </label>
                );
              })}
            </div>
          </fieldset>
        );
      })}
    </div>
  );
}

function ChipsModulos({ modulos }: { modulos: ChaveModulo[] }) {
  const { shell, config } = useT();
  if (modulos.length === 0) {
    return <span className="text-[12px] text-neutral-400">{config.equipe.semModulos}</span>;
  }
  return (
    <div className="flex flex-wrap gap-1">
      {modulos.map((modulo) => (
        <span key={modulo} className="rounded-full bg-ink/[0.06] px-2 py-0.5 text-[11px] font-semibold text-neutral-600">
          {shell.nav.modulos[modulo]}
        </span>
      ))}
    </div>
  );
}

export function EquipeCard({ membros, convites, indisponivel }: EquipeCardProps) {
  const t = useT().config.equipe;
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [nome, setNome] = useState("");
  const [modulos, setModulos] = useState<ChaveModulo[]>([]);
  const [convidando, setConvidando] = useState(false);
  const [erroConvite, setErroConvite] = useState<string | null>(null);
  const [convidado, setConvidado] = useState<string | null>(null);
  const [emailNaoEnviado, setEmailNaoEnviado] = useState<string | null>(null);

  const [editando, setEditando] = useState<string | null>(null);
  const [rascunho, setRascunho] = useState<ChaveModulo[]>([]);
  const [salvando, setSalvando] = useState(false);
  const [erroMembro, setErroMembro] = useState<string | null>(null);

  if (indisponivel) {
    return (
      <div className="glass-card rounded-2xl p-5 shadow-panel">
        <p className="rounded-xl border border-dashed border-neutral-300 p-4 text-sm text-neutral-500">{t.indisponivel}</p>
      </div>
    );
  }

  async function handleConvidar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErroConvite(null);
    setConvidado(null);
    setEmailNaoEnviado(null);
    setConvidando(true);
    const result = await convidarFuncionario({ email, nome, modulos });
    setConvidando(false);
    if (result.error) {
      setErroConvite(result.error);
      return;
    }
    if (result.emailNaoEnviado) {
      setEmailNaoEnviado(result.emailNaoEnviado);
    } else {
      setConvidado(email.trim().toLowerCase());
    }
    setEmail("");
    setNome("");
    setModulos([]);
    router.refresh();
  }

  async function handleSalvarAcessos(membro: MembroEquipe) {
    setErroMembro(null);
    setSalvando(true);
    const result = await atualizarAcessos(membro.id, rascunho);
    setSalvando(false);
    if (result.error) {
      setErroMembro(result.error);
      return;
    }
    setEditando(null);
    router.refresh();
  }

  async function handleRemover(membro: MembroEquipe) {
    if (!confirm(t.confirmarRemover(membro.nome))) return;
    const result = await removerMembro(membro.id);
    if (result.error) {
      alert(result.error);
      return;
    }
    router.refresh();
  }

  async function handleCancelarConvite(convite: ConvitePendente) {
    if (!confirm(t.confirmarCancelarConvite(convite.email))) return;
    const result = await cancelarConvite(convite.id);
    if (result.error) {
      alert(result.error);
      return;
    }
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-5">
      <form onSubmit={handleConvidar} className="glass-card rounded-2xl p-5 shadow-panel">
        <h2 className="text-[15px] font-extrabold text-ink">{t.convidarTitulo}</h2>
        <p className="mt-1 text-sm text-neutral-500">{t.convidarTexto}</p>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="convite-email" className="text-sm font-medium text-ink">
              {t.email}
            </label>
            <input
              id="convite-email"
              type="email"
              required
              autoComplete="off"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t.emailPh}
              className={INPUT}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="convite-nome" className="text-sm font-medium text-ink">
              {t.nome}
            </label>
            <input
              id="convite-nome"
              type="text"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder={t.nomePh}
              className={INPUT}
            />
          </div>
        </div>

        <p className="mb-2 mt-4 text-sm font-medium text-ink">{t.modulos}</p>
        <SeletorModulos idBase="convite" selecionados={modulos} onChange={setModulos} />

        {erroConvite && (
          <p className="mt-3 text-sm text-red" role="alert">
            {erroConvite}
          </p>
        )}

        <div className="mt-4">
          <button type="submit" disabled={convidando} className={BOTAO_VERDE}>
            {convidando ? t.convidando : t.convidar}
          </button>
        </div>

        {convidado && (
          <p className="mt-4 rounded-xl border border-green/30 bg-green/[0.07] p-4 text-sm text-ink" role="status">
            {rich(t.conviteCriado(convidado))}
          </p>
        )}
        {emailNaoEnviado && (
          <p className="mt-4 rounded-xl border border-amber/40 bg-amber/[0.08] p-4 text-sm text-ink" role="alert">
            {t.emailNaoEnviado(emailNaoEnviado)}
          </p>
        )}
      </form>

      <div className="glass-card rounded-2xl p-5 shadow-panel">
        <h2 className="text-[15px] font-extrabold text-ink">{t.equipeTitulo}</h2>
        {erroMembro && (
          <p className="mt-2 text-sm text-red" role="alert">
            {erroMembro}
          </p>
        )}
        <ul className="mt-3 flex flex-col divide-y divide-neutral-100 rounded-xl border border-neutral-200">
          {membros.map((membro) => {
            const gestor = membro.papel === "gestor";
            const emEdicao = editando === membro.id;
            return (
              <li key={membro.id} className="flex flex-col gap-3 px-4 py-3">
                <div className="flex flex-wrap items-start gap-3">
                  <div className="chip-tint tint-blue flex h-9 w-9 shrink-0 items-center justify-center rounded-xl">
                    <UserCog className="h-4 w-4" strokeWidth={2.2} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-ink">
                      {membro.nome}
                      {membro.voce && <span className="ml-1.5 text-[12px] font-normal text-neutral-400">({t.voce})</span>}
                    </p>
                    <p className="truncate text-[12px] text-neutral-500">{membro.email}</p>
                    <div className="mt-1.5">
                      {gestor ? (
                        <span className="rounded-full bg-green/15 px-2 py-0.5 text-[11px] font-bold text-green-ink">
                          {t.gestor} · {t.acessoCompleto}
                        </span>
                      ) : (
                        !emEdicao && <ChipsModulos modulos={membro.modulos ?? []} />
                      )}
                    </div>
                  </div>
                  {!gestor && !emEdicao && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setErroMembro(null);
                          setEditando(membro.id);
                          setRascunho(membro.modulos ?? []);
                        }}
                        className={BOTAO_NEUTRO}
                      >
                        {t.editar}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemover(membro)}
                        className="rounded-lg p-2 text-neutral-400 transition-colors hover:bg-red/10 hover:text-red"
                        aria-label={`${t.remover} ${membro.nome}`}
                        title={t.remover}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>

                {emEdicao && (
                  <div className="flex flex-col gap-3">
                    <SeletorModulos idBase={`membro-${membro.id}`} selecionados={rascunho} onChange={setRascunho} />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleSalvarAcessos(membro)}
                        disabled={salvando}
                        className={BOTAO_VERDE}
                      >
                        {salvando ? t.salvando : t.salvar}
                      </button>
                      <button type="button" onClick={() => setEditando(null)} className={BOTAO_NEUTRO}>
                        {t.cancelar}
                      </button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      <div className="glass-card rounded-2xl p-5 shadow-panel">
        <h2 className="text-[15px] font-extrabold text-ink">{t.pendentesTitulo}</h2>
        {convites.length === 0 ? (
          <p className="mt-2 text-sm text-neutral-500">{t.semPendentes}</p>
        ) : (
          <ul className="mt-3 flex flex-col divide-y divide-neutral-100 rounded-xl border border-neutral-200">
            {convites.map((convite) => (
              <li key={convite.id} className="flex flex-wrap items-start gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-ink">{convite.nome ?? convite.email}</p>
                  <p className="text-[12px] text-neutral-500">
                    {convite.nome ? `${convite.email} · ` : ""}
                    {t.convidadoEm(formatDateFromTimestampBR(convite.createdAt))}
                  </p>
                  <div className="mt-1.5">
                    <ChipsModulos modulos={convite.modulos} />
                  </div>
                </div>
                <div className="flex flex-wrap items-start gap-2">
                  <ReenviarConvite conviteId={convite.id} />
                  <button type="button" onClick={() => handleCancelarConvite(convite)} className={BOTAO_NEUTRO}>
                    {t.cancelarConvite}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
