-- 019_pacientes_convenio.sql
-- Campo de convênio no paciente — feedback de usuário (2026-09-24): faltava
-- tanto esse campo quanto a data de nascimento na tela de paciente. A data
-- de nascimento (data_nascimento) já existia na tabela desde sempre, mas
-- nenhum formulário (criar nem editar) nunca expunha o campo — corrigido
-- no código junto com essa migration, não precisa de mais nada aqui pra ela.

alter table public.pacientes add column if not exists convenio text;
