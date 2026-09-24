-- 018_planos_trial.sql
-- Trial de 30 dias sem cartão + plano escolhido (essencial/profissional,
-- sinalizado na landing antes do cadastro, só passa a valer de verdade
-- quando o trial acabar — durante o trial, acesso completo pra todo mundo).

alter table public.clinicas add column if not exists trial_termina_em timestamptz;
alter table public.clinicas add column if not exists plano_escolhido text;
-- Sem processador de pagamento integrado ainda (decisão explícita: o botão
-- "assinar" abre WhatsApp, fechamento é manual por enquanto) — esse campo é
-- quem marca "essa clínica pagou de verdade fora do sistema", até termos
-- cobrança automática de verdade. Fica em 'trial' até o trial acabar; depois
-- só vira 'ativa' se alguém (nós) atualizar manualmente após confirmar o
-- pagamento.
alter table public.clinicas add column if not exists status_assinatura text not null default 'trial';

alter table public.clinicas drop constraint if exists clinicas_plano_escolhido_check;
alter table public.clinicas add constraint clinicas_plano_escolhido_check
  check (plano_escolhido is null or plano_escolhido in ('essencial', 'profissional'));

alter table public.clinicas drop constraint if exists clinicas_status_assinatura_check;
alter table public.clinicas add constraint clinicas_status_assinatura_check
  check (status_assinatura in ('trial', 'ativa'));

-- clinicas foi criada direto no Studio (001 nunca rodou) — não dá pra
-- garantir que created_at existe.
alter table public.clinicas add column if not exists created_at timestamptz not null default now();

-- Preenche trial_termina_em pras clinicas que já existem (criadas antes
-- dessa migration) a partir da data de criação — sem isso ficariam com
-- null, e null é tratado como "trial nunca acaba" no código, o que não é
-- a intenção pra clínicas antigas de teste.
update public.clinicas
set trial_termina_em = created_at + interval '30 days'
where trial_termina_em is null;

drop function if exists public.criar_clinica(text, text, text, text);

create or replace function public.criar_clinica(
  p_nome            text,
  p_cnpj            text default null,
  p_regime          text default 'simples_nacional',
  p_especialidade   text default 'medicina',
  p_plano_escolhido text default null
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
  v_plano_escolhido text;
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

  v_plano_escolhido := nullif(trim(p_plano_escolhido), '');
  if v_plano_escolhido is not null and v_plano_escolhido not in ('essencial','profissional') then
    v_plano_escolhido := null;
  end if;

  -- tipo (o gate grosso) deriva da especialidade: só odontologia e
  -- multiprofissional afetam comportamento (campo de dente) hoje.
  v_tipo := case v_especialidade
    when 'odontologia' then 'dental'
    when 'multiprofissional' then 'both'
    else 'medical'
  end::clinic_type;

  insert into public.clinicas (nome, cnpj, regime_tributario, tipo, especialidade, plano_escolhido, trial_termina_em)
  values (trim(p_nome), nullif(trim(p_cnpj), ''), p_regime, v_tipo, v_especialidade, v_plano_escolhido, now() + interval '30 days')
  returning id into v_id;

  insert into public.usuarios (id, clinica_id, nome, email, role)
  values (v_uid, v_id, split_part(v_email, '@', 1), v_email, 'owner');

  return v_id;
end;
$$;

revoke all on function public.criar_clinica(text,text,text,text,text) from public, anon;
grant execute on function public.criar_clinica(text,text,text,text,text) to authenticated;
