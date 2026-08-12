-- ============================================================
-- Althea — MVP temporário: permite usar auth.uid() como clinic_id
-- em `lancamentos` enquanto nem todo usuário de teste tem
-- usuarios.clinic_id preenchido (ex.: trigger handle_new_user não
-- rodou para esse usuário, ou ele foi criado antes da migration 001).
--
-- ATENÇÃO — TECH DEBT: isso remove o vínculo real com `clinicas` e
-- afrouxa a RLS de lancamentos para também aceitar clinic_id = auth.uid().
-- Reverter assim que todo usuário passar a ter usuarios.clinic_id
-- garantido (voltar a exigir a FK e remover a cláusula `clinic_id =
-- auth.uid()` das políticas abaixo).
-- ============================================================

alter table public.lancamentos
  drop constraint if exists lancamentos_clinic_id_fkey;

drop policy if exists "clinic_members_select_lancamentos" on public.lancamentos;
drop policy if exists "clinic_members_insert_lancamentos" on public.lancamentos;
drop policy if exists "clinic_members_update_lancamentos" on public.lancamentos;
drop policy if exists "clinic_members_delete_lancamentos" on public.lancamentos;

create policy "clinic_members_select_lancamentos" on public.lancamentos
  for select using (
    clinic_id = auth.uid()
    or clinic_id in (select clinic_id from public.usuarios where id = auth.uid())
  );

create policy "clinic_members_insert_lancamentos" on public.lancamentos
  for insert with check (
    clinic_id = auth.uid()
    or clinic_id in (select clinic_id from public.usuarios where id = auth.uid())
  );

create policy "clinic_members_update_lancamentos" on public.lancamentos
  for update using (
    clinic_id = auth.uid()
    or clinic_id in (select clinic_id from public.usuarios where id = auth.uid())
  );

create policy "clinic_members_delete_lancamentos" on public.lancamentos
  for delete using (
    clinic_id = auth.uid()
    or clinic_id in (select clinic_id from public.usuarios where id = auth.uid())
  );
