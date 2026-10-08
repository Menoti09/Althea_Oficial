-- =====================================================================
-- 023_convite_conta_existente.sql
-- Convite pra quem já tem conta com clínica própria VAZIA.
--
-- Antes: aceitar_convite recusava (JA_TEM_CLINICA) qualquer um que já
-- tivesse vínculo em usuarios, e /convite mandava a pessoa pro dashboard da
-- clínica dela — vazia. Era o caso da conta de teste que caiu em "Vamos
-- configurar sua clínica" pelo fluxo antigo: o funcionário via tudo zerado
-- e tinha que lançar os dados da clínica na mão.
--
-- Agora: se a clínica atual da pessoa está vazia (sem lançamento,
-- agendamento, paciente ou procedimento), sem outros membros e sem
-- assinatura paga, o vínculo passa pra clínica do convite com os módulos
-- liberados. A clínica vazia antiga fica no banco, sem ninguém (não apaga
-- nada). Clínica com dado continua recusando — ninguém perde a própria
-- empresa por clicar num convite.
--
-- Idempotente (pode rodar de novo).
-- =====================================================================

create or replace function public.clinica_sem_dados(p_clinica uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_tabela text;
  v_tem    boolean;
begin
  foreach v_tabela in array array['lancamentos', 'agendamentos', 'pacientes', 'procedimentos'] loop
    if to_regclass('public.' || v_tabela) is not null then
      execute format('select exists (select 1 from public.%I where clinica_id = $1)', v_tabela)
        into v_tem using p_clinica;
      if v_tem then return false; end if;
    end if;
  end loop;
  return true;
end;
$$;

revoke all on function public.clinica_sem_dados(uuid) from public, anon, authenticated;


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
  v_atual      uuid;
begin
  if v_uid is null then raise exception 'NAO_AUTENTICADO'; end if;

  select email, email_confirmed_at, raw_user_meta_data
    into v_email, v_confirmado, v_meta
    from auth.users where id = v_uid;

  if v_confirmado is null then raise exception 'EMAIL_NAO_CONFIRMADO'; end if;

  select * into v_convite
    from public.convites
   where id = p_convite
     and aceito_em is null
     and lower(email) = lower(v_email)
   for update;
  if not found then raise exception 'CONVITE_INVALIDO'; end if;

  select clinica_id into v_atual from public.usuarios where id = v_uid;

  if v_atual is null then
    insert into public.usuarios (id, clinica_id, nome, email, role, modulos)
    values (
      v_uid,
      v_convite.clinica_id,
      coalesce(nullif(trim(v_meta->>'full_name'), ''), v_convite.nome, split_part(v_email, '@', 1)),
      v_email,
      'staff',
      public.filtrar_modulos(v_convite.modulos)
    );
  elsif v_atual <> v_convite.clinica_id then
    if exists (select 1 from public.usuarios where clinica_id = v_atual and id <> v_uid) then
      raise exception 'JA_TEM_CLINICA';
    end if;
    if not public.clinica_sem_dados(v_atual)
       or exists (select 1 from public.clinicas where id = v_atual and status_assinatura = 'ativa') then
      raise exception 'JA_TEM_CLINICA_COM_DADOS';
    end if;

    update public.usuarios
       set clinica_id = v_convite.clinica_id,
           role       = 'staff',
           modulos    = public.filtrar_modulos(v_convite.modulos)
     where id = v_uid;
  end if;
  -- v_atual = clínica do convite: já está na equipe, só fecha o convite.

  update public.convites set aceito_em = now(), aceito_por = v_uid where id = v_convite.id;

  return v_convite.clinica_id;
end;
$$;

revoke all on function public.aceitar_convite(uuid) from public, anon;
grant execute on function public.aceitar_convite(uuid) to authenticated;
