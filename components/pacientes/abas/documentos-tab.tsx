"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import { FileSignature, FileCheck2, Pill, Stamp, Printer, Trash2 } from "lucide-react";
import {
  createDocumento,
  deleteDocumento,
  type DocumentoTipo,
} from "@/app/(dashboard)/pacientes/documentos-actions";
import { formatDateTimeBR } from "@/lib/format";

interface Documento {
  id: string;
  tipo: DocumentoTipo;
  titulo: string;
  conteudo: string;
  created_at: string;
}

const CATEGORIAS: { tipo: DocumentoTipo; label: string; icon: typeof FileSignature }[] = [
  { tipo: "contrato", label: "Contrato", icon: FileSignature },
  { tipo: "termo_consentimento", label: "Termo de Consentimento", icon: FileCheck2 },
  { tipo: "receituario", label: "Receituário", icon: Pill },
  { tipo: "atestado", label: "Atestado", icon: Stamp },
];

function imprimirDocumento(doc: Documento) {
  const janela = window.open("", "_blank", "width=700,height=800");
  if (!janela) return;
  janela.document.write(`
    <html>
      <head><title>${doc.titulo}</title></head>
      <body style="font-family: sans-serif; padding: 32px; white-space: pre-wrap;">
        <h2>${doc.titulo}</h2>
        <p>${doc.conteudo}</p>
      </body>
    </html>
  `);
  janela.document.close();
  janela.print();
}

export function DocumentosTab({ pacienteId }: { pacienteId: string }) {
  const [documentos, setDocumentos] = useState<Documento[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoriaAtiva, setCategoriaAtiva] = useState<DocumentoTipo | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [titulo, setTitulo] = useState("");
  const [conteudo, setConteudo] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchDocumentos = useCallback(async () => {
    const supabase = createClient();
    const { data: rows, error: fetchError } = await supabase
      .from("documentos_paciente")
      .select("id, tipo, titulo, conteudo, created_at")
      .eq("paciente_id", pacienteId)
      .order("created_at", { ascending: false });

    if (fetchError) {
      console.error("DocumentosTab: falha ao buscar documentos", fetchError);
    } else {
      setDocumentos(rows || []);
    }
    setLoading(false);
  }, [pacienteId]);

  useEffect(() => {
    fetchDocumentos();
  }, [fetchDocumentos]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!categoriaAtiva) return;

    if (!titulo.trim() || !conteudo.trim()) {
      setError("Preencha título e conteúdo.");
      return;
    }

    setIsSubmitting(true);
    const result = await createDocumento({
      pacienteId,
      tipo: categoriaAtiva,
      titulo: titulo.trim(),
      conteudo: conteudo.trim(),
    });
    setIsSubmitting(false);

    if (result.error) {
      setError(result.error);
      return;
    }

    setTitulo("");
    setConteudo("");
    setFormOpen(false);
    await fetchDocumentos();
  }

  async function handleDelete(id: string) {
    if (!confirm("Remover este documento? Essa ação não pode ser desfeita.")) return;

    const result = await deleteDocumento(id);
    if (result.error) {
      alert(`Erro: ${result.error}`);
      return;
    }
    await fetchDocumentos();
  }

  if (loading) return <p className="text-sm text-neutral-500">Carregando...</p>;

  const documentosDaCategoria = documentos.filter((d) => d.tipo === categoriaAtiva);

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        {CATEGORIAS.map(({ tipo, label, icon: Icon }) => {
          const qtd = documentos.filter((d) => d.tipo === tipo).length;
          const ativo = categoriaAtiva === tipo;
          return (
            <button
              key={tipo}
              type="button"
              onClick={() => {
                setCategoriaAtiva(ativo ? null : tipo);
                setFormOpen(false);
                setError(null);
              }}
              className={`flex flex-col items-center gap-1.5 rounded-lg border p-3 text-center transition-colors ${
                ativo
                  ? "border-green bg-green/5"
                  : "border-neutral-200 bg-white hover:border-neutral-300"
              }`}
            >
              <Icon size={22} className={ativo ? "text-green" : "text-navy"} strokeWidth={1.8} />
              <span className="text-xs font-medium text-navy">{label}</span>
              <span className="text-[11px] text-neutral-400">
                {qtd === 0 ? "Nenhum" : `${qtd} salvo${qtd > 1 ? "s" : ""}`}
              </span>
            </button>
          );
        })}
      </div>

      {categoriaAtiva && (
        <div className="rounded border border-neutral-200 bg-white p-3">
          {documentosDaCategoria.length === 0 ? (
            <p className="text-sm text-neutral-500">
              Nenhum {CATEGORIAS.find((c) => c.tipo === categoriaAtiva)?.label.toLowerCase()} ainda.
            </p>
          ) : (
            <ul className="space-y-2">
              {documentosDaCategoria.map((doc) => (
                <li
                  key={doc.id}
                  className="flex items-center justify-between gap-2 border-b border-neutral-100 pb-2 last:border-0 last:pb-0"
                >
                  <div>
                    <p className="text-sm font-medium text-navy">{doc.titulo}</p>
                    <p className="text-xs text-neutral-400">
                      {formatDateTimeBR(doc.created_at)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <button
                      type="button"
                      onClick={() => imprimirDocumento(doc)}
                      className="flex items-center gap-1 text-xs text-neutral-500 hover:text-navy"
                    >
                      <Printer size={13} />
                      Imprimir
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(doc.id)}
                      className="flex items-center gap-1 text-xs text-neutral-500 hover:text-red"
                    >
                      <Trash2 size={13} />
                      Remover
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {formOpen ? (
            <form onSubmit={handleSubmit} className="mt-3 flex flex-col gap-2">
              <input
                type="text"
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
                placeholder="Título (ex.: Contrato de tratamento)"
                className="rounded border border-neutral-300 px-2 py-1.5 text-sm text-navy outline-none focus:border-green"
              />
              <textarea
                value={conteudo}
                onChange={(e) => setConteudo(e.target.value)}
                placeholder="Conteúdo do documento"
                rows={5}
                className="rounded border border-neutral-300 px-2 py-1.5 text-sm text-navy outline-none focus:border-green"
              />
              {error && (
                <p className="text-xs text-red" role="alert">
                  {error}
                </p>
              )}
              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="rounded bg-green px-3 py-1.5 text-xs font-medium text-white hover:opacity-90 disabled:opacity-60"
                >
                  {isSubmitting ? "Salvando..." : "Salvar documento"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFormOpen(false);
                    setError(null);
                  }}
                  className="rounded px-3 py-1.5 text-xs font-medium text-neutral-500 hover:text-neutral-700"
                >
                  Cancelar
                </button>
              </div>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setFormOpen(true)}
              className="mt-3 text-sm text-green hover:underline"
            >
              + Novo {CATEGORIAS.find((c) => c.tipo === categoriaAtiva)?.label.toLowerCase()}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
