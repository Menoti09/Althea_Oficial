-- 014: tabela para o formulário de captação da landing page.
--
-- Diferente de `leads` (que é um lead QUE UMA CLÍNICA JÁ CLIENTE cadastra
-- sobre um paciente em potencial dela, escopado por clinica_id via RLS),
-- isso aqui é gente interessada em virar cliente da Althea — visitante
-- anônimo do site, sem clinica_id, sem sessão. Não dá pra usar `leads`
-- pra isso.
--
-- Sem policy de select: nem anon nem authenticated leem essa tabela por
-- RLS. Leitura é via SQL editor do Supabase Studio (conexão do dono do
-- projeto, fora do RLS), até existir um painel interno.

create table if not exists public.contatos_site (
  id         uuid primary key default uuid_generate_v4(),
  nome       text not null,
  email      text not null,
  whatsapp   text not null,
  clinica    text not null,
  origem     text not null default 'landing',
  criado_em  timestamptz not null default now()
);

comment on table public.contatos_site is 'Formulário de captação da landing page — leads pré-cadastro, sem clinica_id.';

alter table public.contatos_site enable row level security;
alter table public.contatos_site force row level security;

drop policy if exists anon_insert_contato on public.contatos_site;

create policy anon_insert_contato on public.contatos_site
  for insert to anon, authenticated
  with check (true);
