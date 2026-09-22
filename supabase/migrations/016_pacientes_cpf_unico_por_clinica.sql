-- 016_pacientes_cpf_unico_por_clinica.sql
-- A tabela pacientes foi criada direto no Studio (sem migration rastreada,
-- mesmo padrão já visto em clinicas/procedimentos) com uma constraint
-- UNIQUE global em cpf — ou seja, duas clínicas diferentes não podiam ter
-- cada uma seu próprio paciente com o mesmo CPF, mesmo sendo tenants
-- isolados via RLS. Além de travar cadastros legítimos, isso vaza
-- informação entre clínicas: a mensagem de erro "CPF já existe" denuncia
-- que aquele CPF está cadastrado em ALGUMA clínica do sistema, sem RLS
-- nenhuma proteger essa inferência (a checagem de unicidade roda antes/fora
-- da RLS). Corrige pra unicidade composta (clinica_id, cpf) — mesmo cpf
-- pode existir em clínicas diferentes, mas não duas vezes na mesma clínica.

-- Acha e derruba QUALQUER constraint UNIQUE cuja coluna seja só `cpf` —
-- não dá pra confiar no nome, já que foi criada pelo Studio, não por uma
-- migration nossa (não existe padrão de nome garantido).
do $$
declare
  con record;
begin
  for con in
    select c.conname
    from pg_constraint c
    join pg_class t on t.oid = c.conrelid
    where t.relname = 'pacientes'
      and c.contype = 'u'
      and c.conkey = (
        select array_agg(a.attnum order by a.attnum)
        from pg_attribute a
        where a.attrelid = t.oid and a.attname = 'cpf'
      )
  loop
    execute format('alter table public.pacientes drop constraint %I', con.conname);
  end loop;
end
$$;

-- Fallback, caso tenha sido criada como índice único solto (sem constraint).
drop index if exists public.pacientes_cpf_key;
drop index if exists public.pacientes_cpf_idx;
drop index if exists public.pacientes_cpf_unique;

alter table public.pacientes drop constraint if exists pacientes_clinica_cpf_key;
alter table public.pacientes
  add constraint pacientes_clinica_cpf_key unique (clinica_id, cpf);
