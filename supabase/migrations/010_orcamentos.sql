-- 010_orcamentos.sql
-- Orçamentos por paciente + itens vinculados a procedimentos.
-- Segue o modelo de 007_multi_tenancy_rls.sql: user_clinica_ids(), RLS force,
-- policies tenant_* to authenticated.

-- Enum de status
drop type if exists orcamento_status cascade;
create type orcamento_status as enum ('aberto', 'aprovado', 'recusado');

-- Tabela: orcamentos
create table if not exists public.orcamentos (
  id           uuid primary key default uuid_generate_v4(),
  clinica_id   uuid not null references public.clinicas(id) on delete cascade,
  paciente_id  uuid not null references public.pacientes(id) on delete cascade,
  descricao    text,
  status       orcamento_status not null default 'aberto',
  data         date not null default current_date,
  decidido_em  timestamptz,
  observacoes  text,
  created_at   timestamptz not null default now()
);

comment on table public.orcamentos is 'Orçamentos apresentados a pacientes. O valor total vem da soma de orcamento_itens.';

-- Tabela: orcamento_itens
create table if not exists public.orcamento_itens (
  id              uuid primary key default uuid_generate_v4(),
  clinica_id      uuid not null references public.clinicas(id) on delete cascade,
  orcamento_id    uuid not null references public.orcamentos(id) on delete cascade,
  procedimento_id uuid references public.procedimentos(id) on delete set null,
  descricao       text not null,
  quantidade      integer not null default 1 check (quantidade > 0),
  valor_unitario  numeric(12,2) not null check (valor_unitario >= 0),
  created_at      timestamptz not null default now()
);

comment on table public.orcamento_itens is 'Itens de um orçamento. procedimento_id liga ao catálogo para o cálculo de margem; descricao guarda o nome no momento do orçamento.';

-- Índices
create index if not exists idx_orcamentos_clinica     on public.orcamentos(clinica_id);
create index if not exists idx_orcamentos_paciente    on public.orcamentos(paciente_id);
create index if not exists idx_orcamentos_status      on public.orcamentos(clinica_id, status);
create index if not exists idx_orc_itens_clinica      on public.orcamento_itens(clinica_id);
create index if not exists idx_orc_itens_orcamento    on public.orcamento_itens(orcamento_id);

-- RLS no mesmo padrão da 007
do $rls$
declare t text;
begin
  foreach t in array array['orcamentos','orcamento_itens'] loop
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

-- View de conveniência: total por orçamento
create or replace view public.orcamentos_com_total as
select
  o.*,
  coalesce(sum(i.quantidade * i.valor_unitario), 0) as valor_total,
  count(i.id) as qtd_itens
from public.orcamentos o
left join public.orcamento_itens i on i.orcamento_id = o.id
group by o.id;