-- CET Navigator: fixes from the Supabase security & performance advisors. Safe to re-run.

-- 1. handle_new_user only runs as the sign-up trigger; nobody should call it over the API.
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- 2. Move is_admin() out of the API-exposed public schema. Policies still call it.
create schema if not exists private;
grant usage on schema private to anon, authenticated;

create or replace function private.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from public.profiles where id = (select auth.uid())), false);
$$;
revoke execute on function private.is_admin() from public;
grant execute on function private.is_admin() to anon, authenticated;

-- 3. Reference data: one SELECT policy, and separate admin-only write policies
--    (a FOR ALL policy also applied to SELECT, so reads were checked twice).
drop policy if exists "colleges admin write" on public.colleges;
drop policy if exists "colleges admin insert" on public.colleges;
drop policy if exists "colleges admin update" on public.colleges;
drop policy if exists "colleges admin delete" on public.colleges;
create policy "colleges admin insert" on public.colleges for insert to authenticated with check ((select private.is_admin()));
create policy "colleges admin update" on public.colleges for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "colleges admin delete" on public.colleges for delete to authenticated using ((select private.is_admin()));

drop policy if exists "cutoffs admin write" on public.cutoffs;
drop policy if exists "cutoffs admin insert" on public.cutoffs;
drop policy if exists "cutoffs admin update" on public.cutoffs;
drop policy if exists "cutoffs admin delete" on public.cutoffs;
create policy "cutoffs admin insert" on public.cutoffs for insert to authenticated with check ((select private.is_admin()));
create policy "cutoffs admin update" on public.cutoffs for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "cutoffs admin delete" on public.cutoffs for delete to authenticated using ((select private.is_admin()));

drop function if exists public.is_admin();

-- 4. Evaluate auth.uid() once per query, not once per row.
drop policy if exists "own profile read" on public.profiles;
create policy "own profile read" on public.profiles for select to authenticated using ((select auth.uid()) = id);
drop policy if exists "own profile update" on public.profiles;
create policy "own profile update" on public.profiles for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

drop policy if exists "own saved options" on public.saved_options;
create policy "own saved options" on public.saved_options for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- 5. Index for the saved_options -> colleges foreign key.
create index if not exists idx_saved_options_college on public.saved_options (college_code);
