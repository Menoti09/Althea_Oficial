-- 015_especialidade_tratamentos_documentos.sql
-- Área de atuação da clínica (gate pra campo de dente em Tratamentos) +
-- tabela de tratamentos por paciente + documentos por paciente + notas
-- fiscais (registro interno, sem integração real com emissor ainda).
-- Mesmo padrão de 010/011: user_clinica_ids(), RLS force, tenant_* policies.

-- ---------------------------------------------------------------------
-- 1. Área de atuação — criar_clinica passa a aceitar p_especialidade
-- ---------------------------------------------------------------------
-- clinicas.tipo (clinic_type: medical/dental/both) deveria já existir desde
-- 001_initial_schema.sql, mas nesse banco real 001 nunca rodou de fato (a
-- tabela clinicas foi criada direto no Studio, sem enum nem coluna tipo) —
-- por isso criamos os dois aqui de forma defensiva (if not exists), em vez
-- de assumir que já existem. tipo continua sendo o "gate" grosso
-- (odontológica ou não) usado pelo campo de dente em Tratamentos.
-- clinicas.especialidade é o rótulo fino pra UI/copy (odontologia/medicina/
-- psicologia/fisioterapia/multiprofissional).

-- Mesmo padrão de drop+create já usado neste arquivo (tratamento_status,
-- documento_tipo, nota_fiscal_status) e em 010_orcamentos.sql — mais simples
-- e comprovadamente funciona neste projeto do que um check via pg_type.
drop type if exists clinic_type cascade;
create type clinic_type as enum ('medical', 'dental', 'both');

alter table public.clinicas add column if not exists tipo clinic_type not null default 'medical';
alter table public.clinicas add column if not exists especialidade text;

alter table public.clinicas drop constraint if exists clinicas_especialidade_check;
alter table public.clinicas add constraint clinicas_especialidade_check
  check (especialidade is null or especialidade in (
    'odontologia', 'medicina', 'psicologia', 'fisioterapia', 'multiprofissional'
  ));

create or replace function public.criar_clinica(
  p_nome          text,
  p_cnpj          text default null,
  p_regime        text default 'simples_nacional',
  p_especialidade text default 'medicina'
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
  v_especialidade text;
  v_tipo  clinic_type;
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

  v_especialidade := coalesce(nullif(trim(p_especialidade), ''), 'medicina');
  if v_especialidade not in ('odontologia','medicina','psicologia','fisioterapia','multiprofissional') then
    v_especialidade := 'medicina';
  end if;

  -- tipo (o gate grosso) deriva da especialidade: só odontologia e
  -- multiprofissional afetam comportamento (campo de dente) hoje.
  v_tipo := case v_especialidade
    when 'odontologia' then 'dental'
    when 'multiprofissional' then 'both'
    else 'medical'
  end::clinic_type;

  insert into public.clinicas (nome, cnpj, regime_tributario, tipo, especialidade)
  values (trim(p_nome), nullif(trim(p_cnpj), ''), p_regime, v_tipo, v_especialidade)
  returning id into v_id;

  insert into public.usuarios (id, clinica_id, nome, email, role)
  values (v_uid, v_id, split_part(v_email, '@', 1), v_email, 'owner');

  return v_id;
end;
$$;

revoke all on function public.criar_clinica(text,text,text,text) from public, anon;
grant execute on function public.criar_clinica(text,text,text,text) to authenticated;

-- ---------------------------------------------------------------------
-- 2. Tabela: tratamentos (procedimentos realizados/planejados por paciente)
-- ---------------------------------------------------------------------
drop type if exists tratamento_status cascade;
create type tratamento_status as enum ('planejado', 'em_andamento', 'concluido');

create table if not exists public.tratamentos (
  id              uuid primary key default uuid_generate_v4(),
  clinica_id      uuid not null references public.clinicas(id) on delete cascade,
  paciente_id     uuid not null references public.pacientes(id) on delete cascade,
  procedimento_id uuid references public.procedimentos(id) on delete set null,
  descricao       text not null,
  -- Notação odontológica (ex.: "11", "26") — só faz sentido pra clínica
  -- odontológica, a UI só mostra esse campo quando clinicas.tipo é
  -- 'dental'/'both'. Fica null pras demais especialidades.
  dente           text,
  status          tratamento_status not null default 'planejado',
  data            date not null default current_date,
  observacoes     text,
  created_at      timestamptz not null default now()
);

comment on table public.tratamentos is 'Tratamentos/procedimentos por paciente. Campo dente só é usado por clínicas odontológicas.';

create index if not exists idx_tratamentos_clinica  on public.tratamentos(clinica_id);
create index if not exists idx_tratamentos_paciente on public.tratamentos(paciente_id);

-- ---------------------------------------------------------------------
-- 3. Tabela: documentos_paciente (contrato, termo, receituário, atestado)
-- ---------------------------------------------------------------------
drop type if exists documento_tipo cascade;
create type documento_tipo as enum ('contrato', 'termo_consentimento', 'receituario', 'atestado');

create table if not exists public.documentos_paciente (
  id           uuid primary key default uuid_generate_v4(),
  clinica_id   uuid not null references public.clinicas(id) on delete cascade,
  paciente_id  uuid not null references public.pacientes(id) on delete cascade,
  tipo         documento_tipo not null,
  titulo       text not null,
  conteudo     text not null,
  criado_por   uuid references auth.users(id) on delete set null,
  created_at   timestamptz not null default now()
);

comment on table public.documentos_paciente is 'Documentos gerados por paciente (contrato, termo de consentimento, receituário, atestado). Texto simples por enquanto, sem template visual nem assinatura digital.';

create index if not exists idx_documentos_clinica  on public.documentos_paciente(clinica_id);
create index if not exists idx_documentos_paciente on public.documentos_paciente(paciente_id);
create index if not exists idx_documentos_tipo      on public.documentos_paciente(clinica_id, tipo);

-- ---------------------------------------------------------------------
-- 4. Tabela: notas_fiscais (registro interno — SEM integração real com
--    emissor de NF-e ainda. Ver app/(dashboard)/notas-fiscais/page.tsx)
-- ---------------------------------------------------------------------
drop type if exists nota_fiscal_status cascade;
create type nota_fiscal_status as enum ('rascunho', 'registrada', 'cancelada');

create table if not exists public.notas_fiscais (
  id           uuid primary key default uuid_generate_v4(),
  clinica_id   uuid not null references public.clinicas(id) on delete cascade,
  paciente_id  uuid references public.pacientes(id) on delete set null,
  descricao    text not null,
  valor        numeric(12,2) not null check (valor >= 0),
  status       nota_fiscal_status not null default 'registrada',
  created_at   timestamptz not null default now()
);

comment on table public.notas_fiscais is 'Registro interno de notas — mock, não emite NF-e de verdade. Nenhum provedor fiscal (NFe.io/eNotas/Focus) conectado ainda.';

create index if not exists idx_notas_fiscais_clinica on public.notas_fiscais(clinica_id);

-- ---------------------------------------------------------------------
-- 5. RLS — mesmo padrão de 010_orcamentos.sql
-- ---------------------------------------------------------------------
do $rls$
declare t text;
begin
  foreach t in array array['tratamentos','documentos_paciente','notas_fiscais'] loop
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
