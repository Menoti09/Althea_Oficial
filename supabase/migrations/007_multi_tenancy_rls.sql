-- =====================================================================
-- 007_multi_tenancy_rls.sql
-- Aplicada em produção via SQL Editor em 2026-08-10.
-- Este arquivo é o registro versionado do que já está no banco.
--
-- ATENÇÃO — SUPERSEDE as migrations 003, 004, 005 e 006:
--   003_lancamentos_clinica_id_fallback.sql
--   004_pacientes_disable_rls.sql
--   005_agendamentos_clinica_id_fallback.sql
--   006_procedimentos_clinica_id_fallback.sql
-- Aquelas implementavam o modelo antigo (clinica_id = auth.uid(), RLS
-- desligado). Num `db reset` elas rodam antes desta, e esta desfaz o
-- efeito delas. Não reintroduzir aquele padrão.
--
-- MODELO ATUAL:
--   clinicas          -> tenant
--   usuarios          -> vínculo (id = auth.users.id, clinica_id FK)
--   clinica_id NUNCA é auth.uid(). No app, sempre getClinicaId().
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. Função helper de isolamento
--
-- SECURITY DEFINER é obrigatório: com RLS ligado em `usuarios`, uma
-- policy que consultasse `usuarios` diretamente entraria em recursão
-- infinita. A função roda fora do RLS e quebra o ciclo.
-- search_path fixo evita schema hijacking.
-- ---------------------------------------------------------------------

create or replace function public.user_clinica_ids()
returns uuid[]
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(array_agg(clinica_id), '{}'::uuid[])
  from public.usuarios
  where id = auth.uid();
$$;

revoke all on function public.user_clinica_ids() from public, anon;
grant execute on function public.user_clinica_ids() to authenticated;


-- ---------------------------------------------------------------------
-- 2. Integridade referencial
-- ---------------------------------------------------------------------

alter table public.usuarios
  drop constraint if exists usuarios_id_fkey;
alter table public.usuarios
  add  constraint usuarios_id_fkey
       foreign key (id) references auth.users(id) on delete cascade;

alter table public.usuarios
  drop constraint if exists usuarios_clinica_id_fkey;
alter table public.usuarios
  add  constraint usuarios_clinica_id_fkey
       foreign key (clinica_id) references public.clinicas(id) on delete cascade;

do $fks$
declare t text;
begin
  foreach t in array array['agendamentos','lancamentos','leads','pacientes','procedimentos'] loop
    execute format('alter table public.%I alter column clinica_id set not null', t);
    execute format('alter table public.%I drop constraint if exists %I', t, t||'_clinica_id_fkey');
    execute format(
      'alter table public.%I add constraint %I
         foreign key (clinica_id) references public.clinicas(id) on delete cascade',
      t, t||'_clinica_id_fkey'
    );
    execute format('create index if not exists %I on public.%I(clinica_id)',
                   'idx_'||t||'_clinica', t);
  end loop;
end
$fks$;


-- ---------------------------------------------------------------------
-- 3. Limpeza de policies do modelo antigo
--
-- lancamentos_policy usava (clinica_id = auth.uid()) e estava aberta a
-- {public}. Policies no Postgres são OR — uma permissiva anula todas as
-- restritivas da mesma tabela.
-- ---------------------------------------------------------------------

drop policy if exists lancamentos_policy on public.lancamentos;


-- ---------------------------------------------------------------------
-- 4. RLS nas tabelas de dados
--
-- `to authenticated` já barra a anon key: request anônimo não casa com
-- nenhuma policy e recebe zero linhas.
-- `force` faz o RLS valer inclusive para o dono da tabela.
-- ---------------------------------------------------------------------

do $rls$
declare t text;
begin
  foreach t in array array['agendamentos','lancamentos','leads','pacientes','procedimentos'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force  row level security', t);

    execute format('drop policy if exists tenant_select on public.%I', t);
    execute format('drop policy if exists tenant_insert on public.%I', t);
    execute format('drop policy if exists tenant_update on public.%I', t);
    execute format('drop policy if exists tenant_delete on public.%I', t);

    execute format($p$
      create policy tenant_select on public.%I for select to authenticated
      using (clinica_id = any (public.user_clinica_ids()))
    $p$, t);

    execute format($p$
      create policy tenant_insert on public.%I for insert to authenticated
      with check (clinica_id = any (public.user_clinica_ids()))
    $p$, t);

    execute format($p$
      create policy tenant_update on public.%I for update to authenticated
      using (clinica_id = any (public.user_clinica_ids()))
      with check (clinica_id = any (public.user_clinica_ids()))
    $p$, t);

    execute format($p$
      create policy tenant_delete on public.%I for delete to authenticated
      using (clinica_id = any (public.user_clinica_ids()))
    $p$, t);
  end loop;
end
$rls$;


-- ---------------------------------------------------------------------
-- 5. RLS nas tabelas de tenancy
--
-- Sem policy de INSERT/DELETE aqui, de propósito: RLS nega por padrão,
-- então criar clínica ou vincular usuário é impossível pelo cliente.
-- O único caminho é a RPC criar_clinica (seção 6). Isso impede alguém
-- de se auto-inserir numa clínica alheia e ler tudo.
-- ---------------------------------------------------------------------

alter table public.clinicas enable row level security;
alter table public.clinicas force  row level security;
alter table public.usuarios enable row level security;
alter table public.usuarios force  row level security;

drop policy if exists clinicas_select on public.clinicas;
create policy clinicas_select on public.clinicas
  for select to authenticated
  using (id = any (public.user_clinica_ids()));

drop policy if exists clinicas_update on public.clinicas;
create policy clinicas_update on public.clinicas
  for update to authenticated
  using (
    exists (
      select 1 from public.usuarios u
      where u.clinica_id = clinicas.id
        and u.id = auth.uid()
        and u.role in ('owner','admin')
    )
  )
  with check (id = any (public.user_clinica_ids()));

drop policy if exists usuarios_select on public.usuarios;
create policy usuarios_select on public.usuarios
  for select to authenticated
  using (clinica_id = any (public.user_clinica_ids()));

drop policy if exists usuarios_update_self on public.usuarios;
create policy usuarios_update_self on public.usuarios
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid() and clinica_id = any (public.user_clinica_ids()));


-- ---------------------------------------------------------------------
-- 6. RPC de onboarding — único caminho de criação de clínica
-- ---------------------------------------------------------------------

create or replace function public.criar_clinica(
  p_nome   text,
  p_cnpj   text default null,
  p_regime text default 'simples_nacional'
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid   uuid := auth.uid();
  v_email text;
  v_id    uuid;
begin
  if v_uid is null then
    raise exception 'Não autenticado';
  end if;

  select email into v_email from auth.users where id = v_uid;
  if v_email is null then
    raise exception 'Usuário inválido';
  end if;

  if coalesce(trim(p_nome), '') = '' then
    raise exception 'Nome da clínica é obrigatório';
  end if;

  -- MVP: 1 clínica por usuário. Remover quando suportar multi-clínica.
  if exists (select 1 from public.usuarios where id = v_uid) then
    raise exception 'Usuário já pertence a uma clínica';
  end if;

  insert into public.clinicas (nome, cnpj, regime_tributario)
  values (trim(p_nome), nullif(trim(p_cnpj), ''), p_regime)
  returning id into v_id;

  insert into public.usuarios (id, clinica_id, nome, email, role)
  values (v_uid, v_id, split_part(v_email, '@', 1), v_email, 'owner');

  return v_id;
end;
$$;

revoke all on function public.criar_clinica(text,text,text) from public, anon;
grant execute on function public.criar_clinica(text,text,text) to authenticated;


-- =====================================================================
-- VERIFICAÇÃO (rodar após aplicar)
-- =====================================================================
-- Nenhuma tabela pública sem RLS:
--   select tablename from pg_tables
--   where schemaname='public' and rowsecurity=false;
--
-- 24 policies, todas {authenticated}:
--   select tablename, policyname, cmd, roles from pg_policies
--   where schemaname='public' order by tablename, cmd;
--
-- Nenhuma policy aberta a {public}:
--   select * from pg_policies
--   where schemaname='public' and 'public' = any(roles);
--
-- Isolamento funcionando (trocar o uuid por um user real):
--   begin;
--     set local role authenticated;
--     set local request.jwt.claims = '{"sub":"<uuid>","role":"authenticated"}';
--     select count(*) from public.pacientes;
--   rollback;
--
-- Anon não lê nada:
--   begin; set local role anon;
--     select count(*) from public.pacientes;
--   rollback;
-- =====================================================================
