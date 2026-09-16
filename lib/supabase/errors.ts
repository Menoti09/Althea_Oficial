/** Codigo Postgres pra "coluna nao existe" (SQLSTATE 42703) — e o que o
 *  PostgREST repassa quando uma migration que adiciona coluna ainda nao
 *  rodou nesse banco. Usado pra distinguir "migration pendente" de erro
 *  de banco de verdade. */
export const PG_UNDEFINED_COLUMN = "42703";
