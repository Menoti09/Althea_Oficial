-- 013: corrige o comment de lancamentos.forma_pagamento.
-- A migration 012 documentou os valores errados ("dinheiro, pix, debito,
-- credito") — os valores que a aplicacao realmente grava sao
-- dinheiro_pix, debito, credito_vista, credito_parcelado.

comment on column public.lancamentos.forma_pagamento is
  'Forma de pagamento do lancamento: dinheiro_pix, debito, credito_vista ou credito_parcelado. Null para lancamentos antigos/sem forma registrada.';
