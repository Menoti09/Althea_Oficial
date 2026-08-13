-- 009: campos de precificacao — base do overhead derivado
alter table public.clinicas
  add column if not exists custo_fixo_mensal numeric,
  add column if not exists horas_uteis_mes numeric,
  add column if not exists custo_hora_padrao numeric;

comment on column public.clinicas.custo_fixo_mensal is
  'Despesas fixas mensais: aluguel, folha, contador, energia, software. Base do rateio de overhead.';
comment on column public.clinicas.horas_uteis_mes is
  'Horas de atendimento disponiveis no mes. Denominador do custo fixo por hora.';
comment on column public.clinicas.custo_hora_padrao is
  'Custo/hora do profissional. Default ao cadastrar procedimento.';
