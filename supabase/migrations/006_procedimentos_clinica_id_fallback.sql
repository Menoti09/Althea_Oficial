-- ============================================================
-- Althea — MVP temporário: mesmo padrão de `pacientes` (004),
-- `agendamentos` (005). `procedimentos` já existia no banco real
-- (confirmado via introspecção do PostgREST) com clinica_id como FK
-- pra clinicas(id). Usuário de teste não tem usuarios.clinica_id
-- preenchido, então `createProcedimento` grava clinica_id = auth.uid()
-- direto — o que violaria essa FK e seria bloqueado pela RLS baseada
-- em usuarios. Por isso:
--
-- 1. Remove a FK de procedimentos.clinica_id (nome descoberto em tempo
--    de execução via information_schema, igual fizemos em agendamentos).
-- 2. Desativa RLS em procedimentos (igual pacientes/agendamentos).
--
-- ATENÇÃO — TECH DEBT: com RLS desativada, QUALQUER usuário autenticado
-- lê/escreve `procedimentos` inteira, de qualquer clínica. Reverter
-- (restaurar a FK e reativar RLS com policy baseada em usuarios.clinica_id)
-- assim que o cadastro/trigger garantir clinica_id pra todo usuário novo.
-- ============================================================

do $$
declare
  fk_name text;
begin
  select tc.constraint_name into fk_name
  from information_schema.table_constraints tc
  join information_schema.key_column_usage kcu
    on tc.constraint_name = kcu.constraint_name
   and tc.table_schema = kcu.table_schema
  where tc.table_schema = 'public'
    and tc.table_name = 'procedimentos'
    and tc.constraint_type = 'FOREIGN KEY'
    and kcu.column_name = 'clinica_id';

  if fk_name is not null then
    execute format('alter table public.procedimentos drop constraint %I', fk_name);
  end if;
end $$;

alter table public.procedimentos disable row level security;
