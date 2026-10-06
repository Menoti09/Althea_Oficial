/** O PostgREST do Supabase devolve no máximo 1000 linhas por consulta
 *  ("Max rows" do projeto) — e corta em silêncio. Pra contas que precisam de
 *  TODAS as linhas de um período (RFM, volume por procedimento), busca em
 *  páginas até acabar. A consulta precisa de uma ordem estável (ex.: por id)
 *  pra página nenhuma pular ou repetir linha. */

const TAMANHO_PAGINA = 1000;
/** Trava de segurança: nenhuma tela deveria precisar de mais que isso. */
const LIMITE_LINHAS = 50_000;

interface Pagina<T> {
  data: T[] | null;
  error: { message: string; code?: string } | null;
}

export async function buscarTodas<T>(
  pagina: (de: number, ate: number) => PromiseLike<Pagina<T>>
): Promise<{ data: T[]; error: Pagina<T>["error"] }> {
  const linhas: T[] = [];
  for (let de = 0; de < LIMITE_LINHAS; de += TAMANHO_PAGINA) {
    const { data, error } = await pagina(de, de + TAMANHO_PAGINA - 1);
    if (error) return { data: linhas, error };
    linhas.push(...(data ?? []));
    if ((data ?? []).length < TAMANHO_PAGINA) break;
  }
  return { data: linhas, error: null };
}
