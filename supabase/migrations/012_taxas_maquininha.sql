-- 012: taxas de maquininha — base do custo real de recebimento
-- Nao altera linhas existentes alem de preencher os defaults abaixo.

alter table public.clinicas
  add column if not exists taxa_debito numeric default 1.99,
  add column if not exists taxa_credito_vista numeric default 3.49,
  add column if not exists taxa_credito_parcelado numeric default 4.99,
  add column if not exists usa_antecipacao boolean default false,
  add column if not exists taxa_antecipacao numeric default 2.00,
  add column if not exists mix_dinheiro_pix numeric default 30,
  add column if not exists mix_debito numeric default 25,
  add column if not exists mix_credito_vista numeric default 25,
  add column if not exists mix_credito_parcelado numeric default 20;

comment on column public.clinicas.taxa_debito is
  'Taxa percentual da adquirente no debito (ex.: 1.99 = 1,99%).';
comment on column public.clinicas.taxa_credito_vista is
  'Taxa percentual da adquirente no credito a vista.';
comment on column public.clinicas.taxa_credito_parcelado is
  'Taxa percentual da adquirente no credito parcelado.';
comment on column public.clinicas.usa_antecipacao is
  'Se a clinica antecipa o recebimento de cartao (soma taxa_antecipacao sobre a fatia em cartao).';
comment on column public.clinicas.taxa_antecipacao is
  'Taxa percentual adicional de antecipacao, aplicada so sobre debito + credito (nunca sobre dinheiro/PIX).';
comment on column public.clinicas.mix_dinheiro_pix is
  'Percentual do faturamento recebido em dinheiro/PIX (sem taxa). Mix + debito + credito_vista + credito_parcelado deve somar 100.';
comment on column public.clinicas.mix_debito is
  'Percentual do faturamento recebido no debito.';
comment on column public.clinicas.mix_credito_vista is
  'Percentual do faturamento recebido no credito a vista.';
comment on column public.clinicas.mix_credito_parcelado is
  'Percentual do faturamento recebido no credito parcelado.';

alter table public.lancamentos
  add column if not exists forma_pagamento text null,
  add column if not exists parcelas integer null;

comment on column public.lancamentos.forma_pagamento is
  'Forma de pagamento do lancamento (ex.: dinheiro, pix, debito, credito). Null para lancamentos antigos/sem forma registrada.';
comment on column public.lancamentos.parcelas is
  'Numero de parcelas, quando forma_pagamento for credito parcelado. Null nos demais casos.';
