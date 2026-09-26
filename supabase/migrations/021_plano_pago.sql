-- 021_plano_pago.sql
-- Separa o plano ESCOLHIDO (intenção — o checkout grava) do plano PAGO (o que
-- libera módulo — só o pagamento confirmado grava).
--
-- Até aqui os dois eram a mesma coluna (plano_escolhido), e o checkout grava
-- nela via registrar_assinatura_asaas, que qualquer usuário logado consegue
-- chamar direto pela API. Com a assinatura 'ativa', isso deixava quem paga o
-- Essencial se passar pro Profissional sem pagar. Agora o acesso segue
-- plano_pago, que só asaas_atualizar_status (com o segredo do webhook) altera.

alter table public.clinicas add column if not exists plano_pago text;

alter table public.clinicas drop constraint if exists clinicas_plano_pago_check;
alter table public.clinicas add constraint clinicas_plano_pago_check
  check (plano_pago is null or plano_pago in ('essencial', 'profissional'));

-- Quem já está com a assinatura ativa: o plano pago é o que estava valendo.
update public.clinicas
   set plano_pago = plano_escolhido
 where status_assinatura = 'ativa'
   and plano_pago is null
   and plano_escolhido in ('essencial', 'profissional');

-- Trava: plano_pago entra na lista de campos que o próprio usuário não edita.
create or replace function public.proteger_campos_assinatura()
returns trigger
language plpgsql
as $$
begin
  if current_user = 'authenticated' and (
       new.status_assinatura      is distinct from old.status_assinatura
    or new.trial_termina_em       is distinct from old.trial_termina_em
    or new.plano_escolhido        is distinct from old.plano_escolhido
    or new.plano_pago             is distinct from old.plano_pago
    or new.asaas_customer_id      is distinct from old.asaas_customer_id
    or new.asaas_subscription_id  is distinct from old.asaas_subscription_id
  ) then
    raise exception 'Campos de assinatura só podem ser alterados pelo sistema';
  end if;
  return new;
end;
$$;

-- Webhook: pagamento confirmado grava também o plano pago.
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
  v_plano   text := case when p_plano in ('essencial', 'profissional') then p_plano end;
begin
  select valor into v_segredo from private.config where chave = 'asaas_webhook_token';
  if v_segredo is null or p_segredo is distinct from v_segredo then
    raise exception 'Não autorizado';
  end if;
  if p_status not in ('ativa', 'inadimplente', 'cancelada') then
    raise exception 'Status inválido';
  end if;

  -- Pagamento confirmado sempre vale (e aponta a clínica pra essa assinatura).
  -- Atraso/cancelamento/estorno só vale se for da assinatura ATUAL — trocar de
  -- plano remove a antiga, e o aviso de remoção dela não pode cancelar a nova.
  update public.clinicas
     set status_assinatura = p_status,
         asaas_subscription_id = case when p_status = 'ativa' then p_subscription_id else asaas_subscription_id end,
         plano_escolhido = case when p_status = 'ativa' and v_plano is not null then v_plano else plano_escolhido end,
         plano_pago = case when p_status = 'ativa' and v_plano is not null then v_plano else plano_pago end,
         assinatura_atualizada_em = now()
   where id = p_clinica_id
     and (p_status = 'ativa' or asaas_subscription_id = p_subscription_id);
end;
$$;
