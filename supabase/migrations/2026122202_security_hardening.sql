-- Add server-side constraints to the audit log used by the admin surface.
alter table public.admin_audit_log
  add constraint admin_audit_action_length
  check (char_length(action) between 1 and 200);

alter table public.admin_audit_log
  add constraint admin_audit_target_type_length
  check (char_length(target_type) between 1 and 100);

alter table public.admin_audit_log
  add constraint admin_audit_target_id_length
  check (target_id is null or char_length(target_id) <= 200);

alter table public.admin_audit_log
  add constraint admin_audit_details_object
  check (jsonb_typeof(details) = 'object');

-- Explicitly revoke direct table mutation except for controlled RLS operations.
revoke insert, update, delete on public.admin_audit_log from anon;
revoke truncate, references, trigger on public.admin_audit_log from anon, authenticated;

-- Keep the role helper unusable outside authenticated sessions.
revoke all on function public.is_animora_admin() from public, anon;
grant execute on function public.is_animora_admin() to authenticated;
