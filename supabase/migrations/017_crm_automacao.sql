-- 017_crm_automacao.sql
-- Liga leads a pacientes de forma permanente (hoje sao entidades soltas -
-- so existia a criacao manual de paciente ao converter um lead, sem
-- guardar o vinculo de volta) e adiciona valor estimado do negocio, pro
-- kanban do CRM mostrar total em R$ por coluna (estilo pipeline de vendas).
-- Isso destrava as automacoes: agendamento criado / orcamento aprovado /
-- primeira receita avancam o lead sozinhos, sem arrastar manualmente.

alter table public.leads add column if not exists paciente_id uuid references public.pacientes(id) on delete set null;
alter table public.leads add column if not exists valor_estimado numeric(12,2);

create index if not exists idx_leads_paciente on public.leads(paciente_id);
