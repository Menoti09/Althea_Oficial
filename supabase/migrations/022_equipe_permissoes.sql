-- =====================================================================
-- 022_equipe_permissoes.sql
-- Perfis de acesso: o gestor da clínica (dono/admin, quem assina) convida
-- funcionários e escolhe quais módulos cada um vê. Feedback do supervisor
-- da FECAP, 2026-10-05.
--
-- Idempotente (pode rodar de novo). Nada muda pra quem já existe: todo
-- vínculo atual é 'owner', e dono/admin passa em todas as travas abaixo.
--
-- Camadas:
--   1. usuarios.modulos (text[]): null = sem restrição (gestor sempre);
--      funcionário = só os módulos liberados. Mesmas chaves de
--      lib/navegacao.ts (lib/permissoes.ts espelha esta regra no app).
--   2. Trava de autoedição: o funcionário não consegue mudar o próprio
--      role/modulos/clinica_id pela API (só pelas RPCs do gestor).
--   3. Policies RESTRITIVAS por módulo nas tabelas de dado: somam (AND)
--      com as tenant_* da 007, que continuam valendo. O app esconde o
--      módulo no menu, mas quem decide o que o funcionário lê e grava é o
--      banco — a anon key + sessão dele chegariam direto na API.
--   4. Convites: o gestor cadastra e-mail + módulos; a pessoa cria a conta
--      com esse e-mail (confirmado) e aceita no onboarding. Sem service
--      role (removida e revogada, ver 007/020).
--   5. As views orcamentos_com_total e debitos_com_saldo passam a respeitar
--      o RLS de quem consulta (security_invoker). Sem isso, view criada pelo
--      dono da tabela ignora o RLS — inclusive o de tenant da 007.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 0. Papel 'staff' (funcionário) no enum, se role for enum (001 criava
--    user_role com owner/admin/staff; o banco de produção foi criado pelo
--    Studio — se a coluna for text, não há o que fazer).
-- ---------------------------------------------------------------------
do $enum$
declare
  v_tipo oid;
begin
  select a.atttypid into v_tipo
    from pg_attribute a
   where a.attrelid = 'public.usuarios'::regclass
     and a.attname = 'role'
     and not a.attisdropped;

  if v_tipo is not null
     and exists (select 1 from pg_type where oid = v_tipo and typtype = 'e')
     and not exists (select 1 from pg_enum where enumtypid = v_tipo and enumlabel = 'staff') then
    execute format('alter type %s add value %L', v_tipo::regtype, 'staff');
  end if;
end
$enum$;


-- ---------------------------------------------------------------------
-- 1. Módulos liberados por usuário
-- ---------------------------------------------------------------------
alter table public.usuarios add column if not exists modulos text[];

comment on column public.usuarios.modulos is
  'Módulos que o funcionário pode abrir (chaves de lib/navegacao.ts). null = sem restrição: gestor (owner/admin) sempre.';

-- Módulos que o gestor pode liberar — Configurações (custos, convênios,
-- equipe, plano) nunca entra. Manter igual a MODULOS_LIBERAVEIS em
-- lib/permissoes.ts (um teste compara as duas listas).
create or replace function public.modulos_liberaveis()
returns text[]
language sql
immutable
set search_path = public, pg_temp
as $$
  select array[
    'visaoGeral', 'radar', 'consultoria', 'previsao', 'chat',
    'lancamentos', 'recebimentos', 'tributario', 'notasFiscais',
    'agenda', 'pacientes', 'procedimentos',
    'clientes', 'margens', 'leads',
    'resultados', 'categorias'
  ]::text[];
$$;

create or replace function public.filtrar_modulos(p_modulos text[])
returns text[]
language sql
immutable
set search_path = public, pg_temp
as $$
  select coalesce(array_agg(distinct m order by m), '{}'::text[])
    from unnest(coalesce(p_modulos, '{}'::text[])) as m
   where m = any (public.modulos_liberaveis());
$$;


-- ---------------------------------------------------------------------
-- 2. Funções de checagem (SECURITY DEFINER pelo mesmo motivo de
--    user_clinica_ids na 007: consultar usuarios de dentro de uma policy
--    sem cair em recursão de RLS).
-- ---------------------------------------------------------------------
create or replace function public.user_e_gestor()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.usuarios
     where id = auth.uid()
       and role::text in ('owner', 'admin')
  );
$$;

-- true se o usuário logado pode abrir pelo menos um dos módulos.
create or replace function public.user_acessa(p_modulos text[])
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.usuarios u
     where u.id = auth.uid()
       and (u.role::text in ('owner', 'admin') or u.modulos is null or u.modulos && p_modulos)
  );
$$;

revoke all on function public.user_e_gestor() from public, anon;
revoke all on function public.user_acessa(text[]) from public, anon;
grant execute on function public.user_e_gestor() to authenticated;
grant execute on function public.user_acessa(text[]) to authenticated;


-- ---------------------------------------------------------------------
-- 3. Trava de autoedição em usuarios
--    usuarios_update_self (007) deixa cada um editar a própria linha — sem
--    isso, o funcionário mudaria o próprio role pra 'owner' ou modulos pra
--    null. Mesmo padrão de proteger_campos_assinatura (020): só barra quem
--    chega pela API (role authenticated); as RPCs abaixo rodam como dono.
-- ---------------------------------------------------------------------
create or replace function public.proteger_campos_usuario()
returns trigger
language plpgsql
as $$
begin
  if current_user = 'authenticated' and (
       new.role::text  is distinct from old.role::text
    or new.modulos     is distinct from old.modulos
    or new.clinica_id  is distinct from old.clinica_id
    or new.id          is distinct from old.id
  ) then
    raise exception 'Perfil de acesso só pode ser alterado pelo gestor da clínica';
  end if;
  return new;
end;
$$;

drop trigger if exists proteger_campos_usuario on public.usuarios;
create trigger proteger_campos_usuario
  before update on public.usuarios
  for each row execute function public.proteger_campos_usuario();

-- Funcionário vê só a própria linha; o gestor vê a equipe toda.
drop policy if exists usuarios_select_perfil on public.usuarios;
create policy usuarios_select_perfil on public.usuarios
  as restrictive for select to authenticated
  using (id = auth.uid() or (select public.user_e_gestor()));


-- ---------------------------------------------------------------------
-- 4. Policies restritivas por módulo
--    Leitura liberada pra todo módulo que precisa daquele dado (ex.: a
--    Agenda lê o nome do paciente; o Radar lê lançamentos). Escrita só pra
--    quem cuida do dado. Casos de automação:
--      - Agenda cria/remove a receita automática do atendimento realizado
--        (só lançamentos com agendamento_id).
--      - Agenda e Pacientes avançam o lead de um paciente (só leads com
--        paciente_id).
--    Tabela que não existir nesse banco é pulada.
-- ---------------------------------------------------------------------
do $rls$
declare
  r record;
  -- Quem lê lançamentos: dashboard, IA (radar/consultoria/previsão/chat),
  -- financeiro e relatórios.
  fin_le  constant text := $$(select public.user_acessa('{visaoGeral,radar,consultoria,previsao,chat,lancamentos,recebimentos,tributario,resultados,categorias}'::text[]))$$;
  fin_gr  constant text := $$(select public.user_acessa('{lancamentos,recebimentos}'::text[]))$$;
  agenda  constant text := $$(select public.user_acessa('{agenda}'::text[]))$$;
  ag_le   constant text := $$(select public.user_acessa('{agenda,visaoGeral,radar,consultoria,previsao,chat,resultados,categorias,clientes,margens}'::text[]))$$;
  pac_le  constant text := $$(select public.user_acessa('{pacientes,agenda,leads,clientes,notasFiscais}'::text[]))$$;
  pac_gr  constant text := $$(select public.user_acessa('{pacientes,leads}'::text[]))$$;
  pac     constant text := $$(select public.user_acessa('{pacientes}'::text[]))$$;
  notas   constant text := $$(select public.user_acessa('{notasFiscais}'::text[]))$$;
  leads   constant text := $$(select public.user_acessa('{leads}'::text[]))$$;
  lead_ag constant text := $$(paciente_id is not null and (select public.user_acessa('{agenda,pacientes}'::text[])))$$;
  procs   constant text := $$(select public.user_acessa('{procedimentos}'::text[]))$$;
  gestor  constant text := $$(select public.user_e_gestor())$$;
begin
  for r in
    select * from (values
      -- tabela,              leitura,                                   inclusão,                                   alteração,                                  exclusão
      ('lancamentos',         fin_le || ' or (agendamento_id is not null and ' || agenda || ')',
                              fin_gr || ' or (agendamento_id is not null and ' || agenda || ')',
                              fin_gr,
                              fin_gr || ' or (agendamento_id is not null and ' || agenda || ')'),
      ('agendamentos',        ag_le,                                     agenda,                                     agenda,                                     agenda),
      ('pacientes',           pac_le,                                    pac_gr,                                     pac_gr,                                     pac),
      ('tratamentos',         pac,                                       pac,                                        pac,                                        pac),
      ('documentos_paciente', pac,                                       pac,                                        pac,                                        pac),
      ('orcamentos',          pac,                                       pac,                                        pac,                                        pac),
      ('orcamento_itens',     pac,                                       pac,                                        pac,                                        pac),
      ('debitos',             pac,                                       pac,                                        pac,                                        pac),
      ('debito_pagamentos',   pac,                                       pac,                                        pac,                                        pac),
      ('notas_fiscais',       notas,                                     notas,                                      notas,                                      notas),
      ('leads',               leads || ' or ' || lead_ag,                leads,                                      leads || ' or ' || lead_ag,                 leads),
      ('procedimentos',       null,                                      procs,                                      procs,                                      procs),
      ('convenios',           null,                                      gestor,                                     gestor,                                     gestor),
      ('convenio_precos',     null,                                      gestor,                                     gestor,                                     gestor)
    ) as t(tabela, leitura, inclusao, alteracao, exclusao)
  loop
    if to_regclass('public.' || r.tabela) is null then
      raise notice '022: tabela % não existe nesse banco, pulando', r.tabela;
      continue;
    end if;

    execute format('drop policy if exists modulo_select on public.%I', r.tabela);
    execute format('drop policy if exists modulo_insert on public.%I', r.tabela);
    execute format('drop policy if exists modulo_update on public.%I', r.tabela);
    execute format('drop policy if exists modulo_delete on public.%I', r.tabela);

    if r.leitura is not null then
      execute format(
        'create policy modulo_select on public.%I as restrictive for select to authenticated using (%s)',
        r.tabela, r.leitura);
    end if;
    execute format(
      'create policy modulo_insert on public.%I as restrictive for insert to authenticated with check (%s)',
      r.tabela, r.inclusao);
    execute format(
      'create policy modulo_update on public.%I as restrictive for update to authenticated using (%s) with check (%s)',
      r.tabela, r.alteracao, r.alteracao);
    execute format(
      'create policy modulo_delete on public.%I as restrictive for delete to authenticated using (%s)',
      r.tabela, r.exclusao);
  end loop;
end
$rls$;


-- ---------------------------------------------------------------------
-- 5. Views respeitam o RLS de quem consulta
-- ---------------------------------------------------------------------
do $views$
begin
  if to_regclass('public.orcamentos_com_total') is not null then
    execute 'alter view public.orcamentos_com_total set (security_invoker = true)';
  end if;
  if to_regclass('public.debitos_com_saldo') is not null then
    execute 'alter view public.debitos_com_saldo set (security_invoker = true)';
  end if;
end
$views$;


-- ---------------------------------------------------------------------
-- 6. Convites
-- ---------------------------------------------------------------------
create table if not exists public.convites (
  id          uuid primary key default gen_random_uuid(),
  clinica_id  uuid not null references public.clinicas(id) on delete cascade,
  email       text not null,
  nome        text,
  modulos     text[] not null default '{}',
  criado_por  uuid references auth.users(id) on delete set null,
  created_at  timestamptz not null default now(),
  aceito_em   timestamptz,
  aceito_por  uuid references auth.users(id) on delete set null
);

comment on table public.convites is
  'Convites do gestor pra funcionários. A pessoa cria a conta com o e-mail do convite e aceita no onboarding (RPC aceitar_convite).';

create unique index if not exists convites_pendente_por_email
  on public.convites (clinica_id, lower(email)) where aceito_em is null;
create index if not exists idx_convites_email_pendente
  on public.convites (lower(email)) where aceito_em is null;

alter table public.convites enable row level security;
alter table public.convites force  row level security;

-- Só o gestor lê os convites da própria clínica. Sem policy de escrita:
-- criar/cancelar/aceitar só pelas RPCs abaixo.
drop policy if exists convites_select on public.convites;
create policy convites_select on public.convites
  for select to authenticated
  using (clinica_id = any (public.user_clinica_ids()) and (select public.user_e_gestor()));


-- ---------------------------------------------------------------------
-- 7. RPCs do gestor
--    Erros saem com um código na mensagem (ex.: 'EMAIL_JA_NA_EQUIPE'),
--    que o app traduz (app/(dashboard)/configuracoes/equipe-actions.ts).
-- ---------------------------------------------------------------------
create or replace function public.criar_convite(p_email text, p_nome text, p_modulos text[])
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_clinica uuid;
  v_email   text := lower(trim(coalesce(p_email, '')));
  v_id      uuid;
begin
  if auth.uid() is null then raise exception 'NAO_AUTENTICADO'; end if;
  if not public.user_e_gestor() then raise exception 'SO_GESTOR'; end if;
  if v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then raise exception 'EMAIL_INVALIDO'; end if;
  if coalesce(array_length(public.filtrar_modulos(p_modulos), 1), 0) = 0 then raise exception 'SEM_MODULOS'; end if;

  select clinica_id into v_clinica from public.usuarios where id = auth.uid();

  if exists (select 1 from public.usuarios where clinica_id = v_clinica and lower(email) = v_email) then
    raise exception 'EMAIL_JA_NA_EQUIPE';
  end if;
  if exists (select 1 from public.convites where clinica_id = v_clinica and lower(email) = v_email and aceito_em is null) then
    raise exception 'CONVITE_PENDENTE';
  end if;

  insert into public.convites (clinica_id, email, nome, modulos, criado_por)
  values (v_clinica, v_email, nullif(trim(p_nome), ''), public.filtrar_modulos(p_modulos), auth.uid())
  returning id into v_id;

  return v_id;
end;
$$;

create or replace function public.cancelar_convite(p_convite uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.user_e_gestor() then raise exception 'SO_GESTOR'; end if;
  delete from public.convites
   where id = p_convite
     and aceito_em is null
     and clinica_id = any (public.user_clinica_ids());
end;
$$;

create or replace function public.atualizar_acessos_membro(p_usuario uuid, p_modulos text[])
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.user_e_gestor() then raise exception 'SO_GESTOR'; end if;
  update public.usuarios
     set modulos = public.filtrar_modulos(p_modulos)
   where id = p_usuario
     and clinica_id = any (public.user_clinica_ids())
     and role::text not in ('owner', 'admin');
  if not found then raise exception 'MEMBRO_NAO_ENCONTRADO'; end if;
end;
$$;

-- Tira o funcionário da clínica (a conta dele continua existindo, só sem
-- clínica: no próximo login cai no onboarding).
create or replace function public.remover_membro(p_usuario uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.user_e_gestor() then raise exception 'SO_GESTOR'; end if;
  delete from public.usuarios
   where id = p_usuario
     and clinica_id = any (public.user_clinica_ids())
     and role::text not in ('owner', 'admin');
  if not found then raise exception 'MEMBRO_NAO_ENCONTRADO'; end if;
end;
$$;


-- ---------------------------------------------------------------------
-- 8. RPCs de quem foi convidado
-- ---------------------------------------------------------------------
-- Convites pendentes pro e-mail (confirmado) de quem está logado.
create or replace function public.meus_convites()
returns table (id uuid, clinica_nome text, created_at timestamptz)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select c.id, cl.nome, c.created_at
    from public.convites c
    join public.clinicas cl on cl.id = c.clinica_id
    join auth.users u on u.id = auth.uid()
   where c.aceito_em is null
     and u.email_confirmed_at is not null
     and lower(c.email) = lower(u.email)
   order by c.created_at desc;
$$;

create or replace function public.aceitar_convite(p_convite uuid)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid        uuid := auth.uid();
  v_email      text;
  v_confirmado timestamptz;
  v_meta       jsonb;
  v_convite    public.convites%rowtype;
begin
  if v_uid is null then raise exception 'NAO_AUTENTICADO'; end if;

  select email, email_confirmed_at, raw_user_meta_data
    into v_email, v_confirmado, v_meta
    from auth.users where id = v_uid;

  if v_confirmado is null then raise exception 'EMAIL_NAO_CONFIRMADO'; end if;
  if exists (select 1 from public.usuarios where id = v_uid) then raise exception 'JA_TEM_CLINICA'; end if;

  select * into v_convite
    from public.convites
   where id = p_convite
     and aceito_em is null
     and lower(email) = lower(v_email)
   for update;
  if not found then raise exception 'CONVITE_INVALIDO'; end if;

  insert into public.usuarios (id, clinica_id, nome, email, role, modulos)
  values (
    v_uid,
    v_convite.clinica_id,
    coalesce(nullif(trim(v_meta->>'full_name'), ''), v_convite.nome, split_part(v_email, '@', 1)),
    v_email,
    'staff',
    public.filtrar_modulos(v_convite.modulos)
  );

  update public.convites set aceito_em = now(), aceito_por = v_uid where id = v_convite.id;

  return v_convite.clinica_id;
end;
$$;

revoke all on function public.criar_convite(text, text, text[]) from public, anon;
revoke all on function public.cancelar_convite(uuid) from public, anon;
revoke all on function public.atualizar_acessos_membro(uuid, text[]) from public, anon;
revoke all on function public.remover_membro(uuid) from public, anon;
revoke all on function public.meus_convites() from public, anon;
revoke all on function public.aceitar_convite(uuid) from public, anon;
grant execute on function public.criar_convite(text, text, text[]) to authenticated;
grant execute on function public.cancelar_convite(uuid) to authenticated;
grant execute on function public.atualizar_acessos_membro(uuid, text[]) to authenticated;
grant execute on function public.remover_membro(uuid) to authenticated;
grant execute on function public.meus_convites() to authenticated;
grant execute on function public.aceitar_convite(uuid) to authenticated;


-- ---------------------------------------------------------------------
-- 9. Checkout só pelo gestor
--    Mesmo corpo da 020, com a checagem de gestor: o funcionário não abre
--    assinatura em nome da clínica chamando a RPC direto.
-- ---------------------------------------------------------------------
create or replace function public.registrar_assinatura_asaas(
  p_customer_id     text,
  p_subscription_id text,
  p_plano           text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_clinica uuid;
begin
  if auth.uid() is null then
    raise exception 'Não autenticado';
  end if;
  if not public.user_e_gestor() then
    raise exception 'Só o gestor da clínica pode assinar';
  end if;
  if p_plano not in ('essencial', 'profissional') then
    raise exception 'Plano inválido';
  end if;

  select clinica_id into v_clinica from public.usuarios where id = auth.uid();
  if v_clinica is null then
    raise exception 'Usuário sem clínica';
  end if;

  update public.clinicas
     set asaas_customer_id = p_customer_id,
         asaas_subscription_id = p_subscription_id,
         plano_escolhido = p_plano,
         assinatura_atualizada_em = now()
   where id = v_clinica;
end;
$$;


-- =====================================================================
-- VERIFICAÇÃO (rodar depois de aplicar)
-- =====================================================================
-- Policies restritivas criadas (uma linha por tabela/comando):
--   select tablename, policyname, cmd, permissive from pg_policies
--    where schemaname = 'public' and policyname like 'modulo_%' order by 1, 3;
--
-- Views com security_invoker:
--   select relname, reloptions from pg_class
--    where relname in ('orcamentos_com_total', 'debitos_com_saldo');
--
-- Funcionário de teste só lê o que foi liberado (trocar o uuid):
--   begin;
--     set local role authenticated;
--     set local request.jwt.claims = '{"sub":"<uuid do funcionário>","role":"authenticated"}';
--     select count(*) from public.lancamentos;  -- 0 se não tiver módulo financeiro
--     select count(*) from public.agendamentos; -- > 0 se tiver Agenda
--   rollback;
-- =====================================================================
