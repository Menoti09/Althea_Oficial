-- 011_debitos.sql
-- Contas a receber por paciente + pagamentos com forma e taxa.
-- Segue o padrão de 007_multi_tenancy_rls.sql.

-- Formas de pagamento configuráveis por clínica
create table if not exists public.formas_pagamento (
  id               uuid primary key default uuid_generate_v4(),
  clinica_id       uuid not null references public.clinicas(id) on delete cascade,
  nome             text not null,
  taxa_percentual  numeric(5,2) not null default 0 check (taxa_percentual >= 0),
  prazo_dias       integer not null default 0 check (prazo_dias >= 0),
  ativo            boolean not null default true,
  created_at       timestamptz not null default now()
);

comment on table public.formas_pagamento is 'Formas de pagamento da clínica com a taxa e o prazo de repasse de cada uma.';
comment on column public.formas_pagamento.prazo_dias is 'Dias até o dinheiro cair na conta. Dinheiro e PIX = 0; cartão costuma ser 30.';

-- Débitos: o que o paciente deve
create table if not exists public.debitos (
  id            uuid primary key default uuid_generate_v4(),
  clinica_id    uuid not null references public.clinicas(id) on delete cascade,
  paciente_id   uuid not null references public.pacientes(id) on delete cascade,
  orcamento_id  uuid references public.orcamentos(id) on delete set null,
  descricao     text not null,
  valor         numeric(12,2) not null check (valor > 0),
  vencimento    date,
  created_at    timestamptz not null default now()
);

comment on table public.debitos is 'Contas a receber por paciente. orcamento_id preenchido quando veio de um orçamento aprovado.';

-- Pagamentos: cada entrada contra um débito
create table if not exists public.debito_pagamentos (
  id                  uuid primary key default uuid_generate_v4(),
  clinica_id          uuid not null references public.clinicas(id) on delete cascade,
  debito_id           uuid not null references public.debitos(id) on delete cascade,
  forma_pagamento_id  uuid references public.formas_pagamento(id) on delete set null,
  forma_nome          text not null,
  valor               numeric(12,2) not null check (valor > 0),
  taxa_percentual     numeric(5,2) not null default 0,
  taxa_valor          numeric(12,2) not null default 0,
  data_pagamento      date not null default current_date,
  data_recebimento    date,
  lancamento_id       uuid references public.lancamentos(id) on delete set null,
  created_at          timestamptz not null default now()
);

comment on table public.debito_pagamentos is 'Pagamentos recebidos. Taxa e nome da forma ficam congelados aqui — config pode mudar depois.';
comment on column public.debito_pagamentos.data_recebimento is 'Quando o dinheiro cai de fato (data_pagamento + prazo_dias da forma).';

-- Índices
create index if not exists idx_formas_pagamento_clinica on public.formas_pagamento(clinica_id);
create index if not exists idx_debitos_clinica          on public.debitos(clinica_id);
create index if not exists idx_debitos_paciente         on public.debitos(paciente_id);
create index if not exists idx_debitos_orcamento        on public.debitos(orcamento_id);
create index if not exists idx_pagamentos_clinica       on public.debito_pagamentos(clinica_id);
create index if not exists idx_pagamentos_debito        on public.debito_pagamentos(debito_id);

-- RLS no padrão da 007
do $rls$
declare t text;
begin
  foreach t in array array['formas_pagamento','debitos','debito_pagamentos'] loop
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

-- View: saldo por débito
create or replace view public.debitos_com_saldo as
select
  d.*,
  coalesce(sum(p.valor), 0)                     as valor_pago,
  d.valor - coalesce(sum(p.valor), 0)           as saldo,
  coalesce(sum(p.taxa_valor), 0)                as taxa_total,
  count(p.id)                                   as qtd_pagamentos
from public.debitos d
left join public.debito_pagamentos p on p.debito_id = d.id
group by d.id;