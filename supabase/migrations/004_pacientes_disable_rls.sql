-- ============================================================
-- Althea — MVP temporário: desativa RLS em `pacientes`
--
-- Mesmo motivo do fallback em `lancamentos` (migration 003):
-- o usuário de teste não tem usuarios.clinica_id preenchido, então
-- a RLS baseada em usuarios bloquearia toda leitura/escrita.
-- `createPaciente` grava clinica_id = auth.uid() diretamente.
--
-- ATENÇÃO — TECH DEBT: com RLS desativada, QUALQUER usuário
-- autenticado pode ler/escrever a tabela `pacientes` inteira,
-- de qualquer clínica. Reverter (reativar RLS com policy baseada
-- em usuarios.clinica_id, igual ao padrão de `002_lancamentos_agendamentos.sql`)
-- assim que o cadastro/trigger estiver garantindo clinica_id para
-- todo usuário novo.
-- ============================================================

alter table public.pacientes disable row level security;
