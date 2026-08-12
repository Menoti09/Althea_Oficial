-- ============================================================
-- Althea — Lançamentos financeiros e agendamentos (idempotente)
-- ============================================================

drop type if exists lancamento_tipo cascade;
drop type if exists agendamento_status cascade;

create type lancamento_tipo as enum ('receita', 'despesa');
create type agendamento_status as enum ('agendado', 'confirmado', 'concluido', 'cancelado');

-- Tabela: lancamentos
create table if not exists public.lancamentos (
  id         uuid primary key default uuid_generate_v4(),
  clinic_id  uuid not null references public.clinicas(id) on delete cascade,
  tipo       lancamento_tipo not null,
  categoria  text not null,
  descricao  text,
  valor      numeric(12,2) not null check (valor >= 0),
  data       date not null,
  created_at timestamptz not null default now()
);

comment on table public.lancamentos is 'Lançamentos financeiros (receitas e despesas) por clínica.';

create index if not exists lancamentos_clinic_data_idx on public.lancamentos (clinic_id, data desc);

-- Tabela: agendamentos
create table if not exists public.agendamentos (
  id            uuid primary key default uuid_generate_v4(),
  clinic_id     uuid not null references public.clinicas(id) on delete cascade,
  paciente_nome text not null,
  procedimento  text,
  valor         numeric(12,2),
  data_hora     timestamptz not null,
  status        agendamento_status not null default 'agendado',
  created_at    timestamptz not null default now()
);

comment on table public.agendamentos is 'Agendamentos e consultas por clínica.';

create index if not exists agendamentos_clinic_data_idx on public.agendamentos (clinic_id, data_hora desc);

-- Row Level Security
alter table public.lancamentos  enable row level security;
alter table public.agendamentos enable row level security;

-- Políticas: lancamentos (isoladas por clínica via public.usuarios)
drop policy if exists "clinic_members_select_lancamentos" on public.lancamentos;
drop policy if exists "clinic_members_insert_lancamentos" on public.lancamentos;
drop policy if exists "clinic_members_update_lancamentos" on public.lancamentos;
drop policy if exists "clinic_members_delete_lancamentos" on public.lancamentos;

create policy "clinic_members_select_lancamentos" on public.lancamentos
  for select using (
    clinic_id in (select clinic_id from public.usuarios where id = auth.uid())
  );

create policy "clinic_members_insert_lancamentos" on public.lancamentos
  for insert with check (
    clinic_id in (select clinic_id from public.usuarios where id = auth.uid())
  );

create policy "clinic_members_update_lancamentos" on public.lancamentos
  for update using (
    clinic_id in (select clinic_id from public.usuarios where id = auth.uid())
  );

create policy "clinic_members_delete_lancamentos" on public.lancamentos
  for delete using (
    clinic_id in (select clinic_id from public.usuarios where id = auth.uid())
  );

-- Políticas: agendamentos (isoladas por clínica via public.usuarios)
drop policy if exists "clinic_members_select_agendamentos" on public.agendamentos;
drop policy if exists "clinic_members_insert_agendamentos" on public.agendamentos;
drop policy if exists "clinic_members_update_agendamentos" on public.agendamentos;
drop policy if exists "clinic_members_delete_agendamentos" on public.agendamentos;

create policy "clinic_members_select_agendamentos" on public.agendamentos
  for select using (
    clinic_id in (select clinic_id from public.usuarios where id = auth.uid())
  );

create policy "clinic_members_insert_agendamentos" on public.agendamentos
  for insert with check (
    clinic_id in (select clinic_id from public.usuarios where id = auth.uid())
  );

create policy "clinic_members_update_agendamentos" on public.agendamentos
  for update using (
    clinic_id in (select clinic_id from public.usuarios where id = auth.uid())
  );

create policy "clinic_members_delete_agendamentos" on public.agendamentos
  for delete using (
    clinic_id in (select clinic_id from public.usuarios where id = auth.uid())
  );
