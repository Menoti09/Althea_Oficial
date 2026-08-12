-- ============================================================
-- Althea — MVP temporário: mesmo padrão de `pacientes` (004) e
-- `lancamentos` (003). Usuário de teste não tem usuarios.clinica_id
-- preenchido, então `createAgendamento` grava clinica_id = auth.uid()
-- diretamente. Isso quebraria a FK de clinica_id -> clinicas(id) e
-- seria bloqueado pela RLS baseada em usuarios, então:
--
-- 1. Remove a FK de agendamentos.clinica_id (nome descoberto em tempo
--    de execução via information_schema — não sabemos o nome exato
--    da constraint no banco real, só o nome da coluna).
-- 2. Desativa RLS em agendamentos (igual à migration 004 de pacientes).
--
-- ATENÇÃO — TECH DEBT: com RLS desativada, QUALQUER usuário autenticado
-- lê/escreve `agendamentos` inteira, de qualquer clínica. Reverter
-- (restaurar a FK e reativar RLS com policy baseada em usuarios.clinica_id,
-- padrão de `002_lancamentos_agendamentos.sql`) assim que o cadastro/
-- trigger estiver garantindo clinica_id para todo usuário novo.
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
    and tc.table_name = 'agendamentos'
    and tc.constraint_type = 'FOREIGN KEY'
    and kcu.column_name = 'clinica_id';

  if fk_name is not null then
    execute format('alter table public.agendamentos drop constraint %I', fk_name);
  end if;
end $$;

alter table public.agendamentos disable row level security;
