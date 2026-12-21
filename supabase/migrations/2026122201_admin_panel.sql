create table if not exists public.admin_audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid not null references auth.users(id),
  action text not null,
  target_type text not null,
  target_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

alter table public.admin_audit_log enable row level security;

create or replace function public.is_animora_admin()
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select coalesce(
    (select (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'),
    false
  );
$$;

revoke all on function public.is_animora_admin() from public, anon;
grant execute on function public.is_animora_admin() to authenticated;

create policy "admins read audit log"
on public.admin_audit_log
for select
to authenticated
using (public.is_animora_admin());

create policy "admins insert audit log"
on public.admin_audit_log
for insert
to authenticated
with check (
  public.is_animora_admin()
  and actor_id = auth.uid()
);

revoke update, delete on public.admin_audit_log from anon, authenticated;

-- Critical mutations must also call is_animora_admin() in their own policies.
-- Example user role setup (run once by a trusted SQL editor):
-- update auth.users
-- set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
-- where email = 'trusted-admin@example.com';
