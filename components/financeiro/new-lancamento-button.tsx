"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Plus, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { createLancamento } from "@/app/(dashboard)/financeiro/actions";
import { todaySP } from "@/lib/calculos";
import { FORMA_PAGAMENTO_OPTIONS } from "@/lib/financeiro/forma-pagamento";
import type { FormaPagamento, LancamentoTipo } from "@/types/dashboard";
import { useT, useTraduzErro } from "@/components/i18n/i18n-provider";

const CATEGORIAS = [
  "Consulta",
  "Procedimento",
  "Material",
  "Aluguel",
  "Salário",
  "Outro",
] as const;

/** "" representa "não informado" — a forma de pagamento é opcional. */
type FormaPagamentoSelecionada = FormaPagamento | "";

export function NewLancamentoButton() {
  const t = useT().financeiro;
  const tr = useTraduzErro();
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [tipo, setTipo] = useState<LancamentoTipo>("receita");
  const [descricao, setDescricao] = useState("");
  const [valor, setValor] = useState("");
  const [categoria, setCategoria] = useState<(typeof CATEGORIAS)[number]>(
    CATEGORIAS[0]
  );
  const [data, setData] = useState(todaySP());
  const [formaPagamento, setFormaPagamento] =
    useState<FormaPagamentoSelecionada>("");
  const [parcelas, setParcelas] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function resetForm() {
    setTipo("receita");
    setDescricao("");
    setValor("");
    setCategoria(CATEGORIAS[0]);
    setData(todaySP());
    setFormaPagamento("");
    setParcelas("");
    setError(null);
  }

  function handleFormaPagamentoChange(value: FormaPagamentoSelecionada) {
    setFormaPagamento(value);
    // Troca pra qualquer forma que não seja parcelado limpa parcelas na
    // hora — não deixa o campo escondido com um valor velho por trás.
    if (value !== "credito_parcelado") {
      setParcelas("");
    }
  }

  function handleTipoChange(value: LancamentoTipo) {
    setTipo(value);
    // Forma de pagamento só é relevante pra receita — trocar pra despesa
    // limpa forma e parcelas na hora, mesmo padrão de handleFormaPagamentoChange.
    if (value !== "receita") {
      setFormaPagamento("");
      setParcelas("");
    }
  }

  const handleClose = useCallback(() => {
    setIsOpen(false);
    resetForm();
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") handleClose();
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, handleClose]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const valorNumerico = Number(valor.replace(",", "."));

    if (!descricao.trim()) {
      setError(tr("Informe uma descrição."));
      return;
    }

    if (!Number.isFinite(valorNumerico) || valorNumerico <= 0) {
      setError(tr("Informe um valor válido."));
      return;
    }

    // Deriva de novo a partir de tipo/formaPagamento em vez de confiar nos
    // states de formaPagamento/parcelas — garante que despesa nunca sai
    // daqui com forma de pagamento, e que débito/à vista/dinheiro nunca
    // saem com número de parcelas, mesmo que os campos tenham ficado com
    // um valor de antes de trocar tipo ou forma de pagamento.
    const formaPagamentoFinal =
      tipo === "receita" && formaPagamento !== "" ? formaPagamento : null;
    const isParcelado = formaPagamentoFinal === "credito_parcelado";
    const parcelasNumero = isParcelado ? Number(parcelas) : null;

    if (isParcelado && (!Number.isInteger(parcelasNumero) || parcelasNumero! < 2)) {
      setError(tr("Informe o número de parcelas (mínimo 2)."));
      return;
    }

    setIsSubmitting(true);

    const result = await createLancamento({
      tipo,
      descricao: descricao.trim(),
      valor: valorNumerico,
      categoria,
      data,
      formaPagamento: formaPagamentoFinal,
      parcelas: isParcelado ? parcelasNumero : null,
    });

    setIsSubmitting(false);

    if (result.error) {
      setError(result.error);
      return;
    }

    handleClose();
    router.refresh();
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2 rounded-lg bg-green px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90"
      >
        <Plus className="h-4 w-4" strokeWidth={2} />
        {t.novo}
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="absolute inset-0" onClick={handleClose} aria-hidden="true" />

          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="new-lancamento-title"
            className="relative max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-xl bg-white p-5 shadow-lg sm:p-6"
          >
            <div className="mb-5 flex items-center justify-between">
              <h2
                id="new-lancamento-title"
                className="text-lg font-semibold text-navy"
              >
                Novo lançamento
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
              <div className="grid grid-cols-2 gap-2 rounded-lg bg-neutral-100 p-1">
                <button
                  type="button"
                  onClick={() => handleTipoChange("receita")}
                  className={cn(
                    "rounded-md py-2 text-sm font-medium transition-colors",
                    tipo === "receita"
                      ? "bg-white text-green shadow-sm"
                      : "text-neutral-500"
                  )}
                >
                  {t.receita}
                </button>
                <button
                  type="button"
                  onClick={() => handleTipoChange("despesa")}
                  className={cn(
                    "rounded-md py-2 text-sm font-medium transition-colors",
                    tipo === "despesa"
                      ? "bg-white text-red shadow-sm"
                      : "text-neutral-500"
                  )}
                >
                  {t.despesa}
                </button>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="descricao"
                  className="text-sm font-medium text-navy"
                >
                  {t.descricao}
                </label>
                <input
                  id="descricao"
                  type="text"
                  required
                  value={descricao}
                  onChange={(event) => setDescricao(event.target.value)}
                  className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                  placeholder={t.descricaoPh}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="valor"
                    className="text-sm font-medium text-navy"
                  >
                    {t.valor}
                  </label>
                  <input
                    id="valor"
                    type="text"
                    inputMode="decimal"
                    required
                    value={valor}
                    onChange={(event) => setValor(event.target.value)}
                    className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                    placeholder="0,00"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="data"
                    className="text-sm font-medium text-navy"
                  >
                    {t.data}
                  </label>
                  <input
                    id="data"
                    type="date"
                    required
                    value={data}
                    onChange={(event) => setData(event.target.value)}
                    className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="categoria"
                  className="text-sm font-medium text-navy"
                >
                  {t.categoriaLabel}
                </label>
                <select
                  id="categoria"
                  required
                  value={categoria}
                  onChange={(event) =>
                    setCategoria(event.target.value as (typeof CATEGORIAS)[number])
                  }
                  className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                >
                  {CATEGORIAS.map((item) => (
                    <option key={item} value={item}>
                      {t.categoria(item)}
                    </option>
                  ))}
                </select>
              </div>

              {tipo === "receita" && (
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="formaPagamento"
                      className="text-sm font-medium text-navy"
                    >
                      {t.formaPagamento}
                    </label>
                    <select
                      id="formaPagamento"
                      value={formaPagamento}
                      onChange={(event) =>
                        handleFormaPagamentoChange(
                          event.target.value as FormaPagamentoSelecionada
                        )
                      }
                      className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                    >
                      <option value="">{t.naoInformado}</option>
                      {FORMA_PAGAMENTO_OPTIONS.map((item) => (
                        <option key={item.value} value={item.value}>
                          {t.formas[item.value]}
                        </option>
                      ))}
                    </select>
                  </div>

                  {formaPagamento === "credito_parcelado" && (
                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="parcelas"
                        className="text-sm font-medium text-navy"
                      >
                        {t.parcelas}
                      </label>
                      <input
                        id="parcelas"
                        type="number"
                        min={2}
                        step={1}
                        required
                        value={parcelas}
                        onChange={(event) => setParcelas(event.target.value)}
                        className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-navy outline-none transition-colors focus:border-green focus:ring-1 focus:ring-green"
                        placeholder={t.parcelasPh}
                      />
                    </div>
                  )}
                </div>
              )}

              {error && (
                <p className="text-sm text-red" role="alert">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="mt-1 rounded-lg bg-green px-3 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? t.salvando : t.confirmar}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
