-- 020_asaas_assinaturas.sql
-- Cobrança recorrente via Asaas + trava de segurança nos campos de assinatura.
--
-- 1) Trava: até aqui a policy clinicas_update deixava o dono editar QUALQUER
--    coluna da própria clínica pelo client — inclusive status_assinatura e
--    trial_termina_em, ou seja, dava pra se auto-liberar sem pagar. Um trigger
--    agora rejeita mudança nesses campos quando quem atualiza é o próprio
--    usuário (role authenticated). As funções SECURITY DEFINER abaixo (e o
--    criar_clinica) rodam como dono da tabela e continuam podendo mexer.
--
-- 2) Webhook sem service role: a rota /api/webhooks/asaas não tem sessão de
--    usuário e o projeto não usa (nem pode usar) a service role key. Quem grava
--    o status é asaas_atualizar_status(), que só aceita a chamada se receber o
--    segredo guardado em private.config — schema fora da API, ninguém lê.

alter table public.clinicas add column if not exists asaas_customer_id text;
alter table public.clinicas add column if not exists asaas_subscription_id text;
alter table public.clinicas add column if not exists assinatura_atualizada_em timestamptz;

create unique index if not exists clinicas_asaas_subscription_id_key
  on public.clinicas (asaas_subscription_id) where asaas_subscription_id is not null;

alter table public.clinicas drop constraint if exists clinicas_status_assinatura_check;
alter table public.clinicas add constraint clinicas_status_assinatura_check
  check (status_assinatura in ('trial', 'ativa', 'inadimplente', 'cancelada'));

-- ---------------------------------------------------------------------
-- 1. Trava dos campos de assinatura
-- ---------------------------------------------------------------------
create or replace function public.proteger_campos_assinatura()
returns trigger
language plpgsql
as $$
begin
  if current_user = 'authenticated' and (
       new.status_assinatura      is distinct from old.status_assinatura
    or new.trial_termina_em       is distinct from old.trial_termina_em
    or new.plano_escolhido        is distinct from old.plano_escolhido
    or new.asaas_customer_id      is distinct from old.asaas_customer_id
    or new.asaas_subscription_id  is distinct from old.asaas_subscription_id
  ) then
    raise exception 'Campos de assinatura só podem ser alterados pelo sistema';
  end if;
  return new;
end;
$$;

drop trigger if exists proteger_campos_assinatura on public.clinicas;
create trigger proteger_campos_assinatura
  before update on public.clinicas
  for each row execute function public.proteger_campos_assinatura();

-- ---------------------------------------------------------------------
-- 2. Segredo do webhook (fora da API)
-- ---------------------------------------------------------------------
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists private.config (
  chave text primary key,
  valor text not null
);
revoke all on private.config from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- 3. Checkout: guarda os ids do Asaas da clínica de quem está logado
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

revoke all on function public.registrar_assinatura_asaas(text, text, text) from public, anon;
grant execute on function public.registrar_assinatura_asaas(text, text, text) to authenticated;

-- ---------------------------------------------------------------------
-- 4. Webhook: atualiza status (só com o segredo certo)
-- ---------------------------------------------------------------------
create or replace function public.asaas_atualizar_status(
  p_segredo         text,
  p_clinica_id      uuid,
  p_subscription_id text,
  p_status          text,
  p_plano           text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_segredo text;
begin
  select valor into v_segredo from private.config where chave = 'asaas_webhook_token';
  if v_segredo is null or p_segredo is distinct from v_segredo then
    raise exception 'Não autorizado';
  end if;
  if p_status not in ('ativa', 'inadimplente', 'cancelada') then
    raise exception 'Status inválido';
  end if;

  -- Pagamento confirmado sempre vale (e aponta a clínica pra essa assinatura).
  -- Atraso/cancelamento só vale se for da assinatura ATUAL — trocar de plano
  -- remove a antiga, e o aviso de remoção dela não pode cancelar a nova.
  update public.clinicas
     set status_assinatura = p_status,
         asaas_subscription_id = case when p_status = 'ativa' then p_subscription_id else asaas_subscription_id end,
         plano_escolhido = case
           when p_status = 'ativa' and p_plano in ('essencial', 'profissional') then p_plano
           else plano_escolhido
         end,
         assinatura_atualizada_em = now()
   where id = p_clinica_id
     and (p_status = 'ativa' or asaas_subscription_id = p_subscription_id);
end;
$$;

revoke all on function public.asaas_atualizar_status(text, uuid, text, text, text) from public;
grant execute on function public.asaas_atualizar_status(text, uuid, text, text, text) to anon, authenticated;
