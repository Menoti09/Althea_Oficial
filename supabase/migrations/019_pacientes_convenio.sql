-- 019_pacientes_convenio.sql
-- Convênios da clínica + dados extras do paciente (feedback de usuário, 2026-09-24).
--
-- Convênio não muda o CUSTO de um procedimento (material, laboratório e hora
-- são os mesmos), muda a RECEITA: cada convênio paga um valor próprio por
-- procedimento, geralmente abaixo do particular, e com prazo de repasse.
-- Por isso: convenios (nome + prazo) e convenio_precos (valor pago por
-- procedimento). Sem preço cadastrado, vale o preco_venda do procedimento.

create table if not exists public.convenios (
  id                     uuid primary key default uuid_generate_v4(),
  clinica_id             uuid not null references public.clinicas(id) on delete cascade,
  nome                   text not null,
  prazo_recebimento_dias integer not null default 30
                         check (prazo_recebimento_dias between 0 and 365),
  created_at             timestamptz not null default now(),
  unique (clinica_id, nome)
);

create table if not exists public.convenio_precos (
  id              uuid primary key default uuid_generate_v4(),
  clinica_id      uuid not null references public.clinicas(id) on delete cascade,
  convenio_id     uuid not null references public.convenios(id) on delete cascade,
  procedimento_id uuid not null references public.procedimentos(id) on delete cascade,
  valor           numeric(12,2) not null check (valor >= 0),
  created_at      timestamptz not null default now(),
  unique (convenio_id, procedimento_id)
);

create index if not exists idx_convenios_clinica       on public.convenios(clinica_id);
create index if not exists idx_convenio_precos_clinica on public.convenio_precos(clinica_id);

-- data_nascimento já é usada pelo código desde antes, mas a tabela pacientes
-- foi criada direto no Studio — garante que a coluna existe.
alter table public.pacientes add column if not exists data_nascimento date;
alter table public.pacientes add column if not exists profissao text;
-- null = particular
alter table public.pacientes add column if not exists convenio_id uuid
  references public.convenios(id) on delete set null;

do $rls$
declare t text;
begin
  foreach t in array array['convenios','convenio_precos'] loop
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
