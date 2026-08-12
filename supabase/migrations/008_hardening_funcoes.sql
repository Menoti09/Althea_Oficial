-- 008: hardening das funcoes SECURITY DEFINER
-- search_path fixo (pg_temp por ultimo) evita sequestro de resolucao de nomes.
-- EXECUTE restrito a authenticated; anon nao chama RPC.

alter function public.user_clinica_ids() set search_path = public, pg_temp;
alter function public.criar_clinica(text, text, text) set search_path = public, pg_temp;

revoke execute on function public.criar_clinica(text, text, text) from public, anon;
revoke execute on function public.user_clinica_ids() from public, anon;

grant execute on function public.criar_clinica(text, text, text) to authenticated;
grant execute on function public.user_clinica_ids() to authenticated;
