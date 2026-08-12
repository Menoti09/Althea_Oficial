-- ============================================================
-- Althea — Schema inicial (idempotente, pode rodar várias vezes)
-- ============================================================

-- Extensões
create extension if not exists "uuid-ossp";

-- Enums (drop cascata para recriar sem conflito)
drop type if exists clinic_type cascade;
drop type if exists plan_tier   cascade;
drop type if exists user_role   cascade;

create type clinic_type as enum ('medical', 'dental', 'both');
create type plan_tier   as enum ('solo', 'clinica', 'rede');
create type user_role   as enum ('owner', 'admin', 'staff');

-- Tabela: clinicas
create table if not exists public.clinicas (
  id         uuid primary key default uuid_generate_v4(),
  nome       text not null,
  tipo       clinic_type not null default 'medical',
  plano      plan_tier   not null default 'solo',
  owner_id   uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

comment on table public.clinicas is 'Clínicas médicas e odontológicas cadastradas na plataforma.';

-- Tabela: usuarios
create table if not exists public.usuarios (
  id         uuid primary key references auth.users(id) on delete cascade,
  clinic_id  uuid references public.clinicas(id) on delete set null,
  nome       text not null,
  email      text not null unique,
  role       user_role not null default 'owner',
  avatar_url text,
  created_at timestamptz not null default now()
);

comment on table public.usuarios is 'Perfis dos usuários vinculados ao auth.users do Supabase.';

-- Row Level Security
alter table public.clinicas enable row level security;
alter table public.usuarios  enable row level security;

-- Políticas: clinicas (drop antes de recriar)
drop policy if exists "owner_select_clinica"  on public.clinicas;
drop policy if exists "owner_update_clinica"  on public.clinicas;
drop policy if exists "member_select_clinica" on public.clinicas;

create policy "owner_select_clinica" on public.clinicas
  for select using (owner_id = auth.uid());

create policy "owner_update_clinica" on public.clinicas
  for update using (owner_id = auth.uid());

create policy "member_select_clinica" on public.clinicas
  for select using (
    id in (select clinic_id from public.usuarios where id = auth.uid())
  );

-- Políticas: usuarios (drop antes de recriar)
drop policy if exists "self_select_usuario"   on public.usuarios;
drop policy if exists "self_update_usuario"   on public.usuarios;
drop policy if exists "clinic_members_select" on public.usuarios;

create policy "self_select_usuario" on public.usuarios
  for select using (id = auth.uid());

create policy "self_update_usuario" on public.usuarios
  for update using (id = auth.uid());

create policy "clinic_members_select" on public.usuarios
  for select using (
    clinic_id in (select clinic_id from public.usuarios where id = auth.uid())
  );

-- Políticas de INSERT (necessárias com RLS ativo)
drop policy if exists "insert_clinica_on_signup" on public.clinicas;
drop policy if exists "insert_usuario_on_signup"  on public.usuarios;

create policy "insert_clinica_on_signup" on public.clinicas
  for insert with check (true);

create policy "insert_usuario_on_signup" on public.usuarios
  for insert with check (true);

-- Trigger: cria clínica + perfil automaticamente no signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  new_clinic_id  uuid;
  v_clinic_type  clinic_type;
  v_plan_tier    plan_tier;
begin
  -- nullif converte string vazia em NULL antes do coalesce;
  -- o bloco exception garante fallback seguro se o valor não bater com o enum
  begin
    v_clinic_type := coalesce(
      nullif(trim(new.raw_user_meta_data->>'clinic_type'), ''),
      'medical'
    )::clinic_type;
  exception when invalid_text_representation then
    v_clinic_type := 'medical';
  end;

  begin
    v_plan_tier := coalesce(
      nullif(trim(new.raw_user_meta_data->>'plan'), ''),
      'solo'
    )::plan_tier;
  exception when invalid_text_representation then
    v_plan_tier := 'solo';
  end;

  insert into public.clinicas (nome, tipo, plano, owner_id)
  values (
    coalesce(nullif(trim(new.raw_user_meta_data->>'clinic_name'), ''), 'Minha Clínica'),
    v_clinic_type,
    v_plan_tier,
    new.id
  )
  returning id into new_clinic_id;

  insert into public.usuarios (id, clinic_id, nome, email, role)
  values (
    new.id,
    new_clinic_id,
    coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), split_part(new.email, '@', 1)),
    new.email,
    'owner'
  );

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
