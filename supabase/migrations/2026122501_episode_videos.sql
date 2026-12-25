-- Episode video uploads: public storage bucket + per-episode video table.
-- Admin-only writes (via is_animora_admin()), public read for the watch page.

-- 1. Public storage bucket for episode video files (max 50 MB).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('episodes', 'episodes', true, 52428800, array['video/mp4','video/webm','video/ogg'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- 2. Table mapping an anime episode to its uploaded video URL.
create table if not exists public.anime_videos (
  anime_slug text not null,
  episode integer not null default 1,
  video_url text not null,
  title text,
  updated_by uuid references auth.users(id),
  updated_at timestamptz not null default timezone('utc', now()),
  primary key (anime_slug, episode)
);

alter table public.anime_videos enable row level security;

grant select on public.anime_videos to anon, authenticated;
grant insert, update, delete on public.anime_videos to authenticated;

drop policy if exists anime_videos_public_read on public.anime_videos;
create policy anime_videos_public_read on public.anime_videos
  for select to anon, authenticated using (true);

drop policy if exists anime_videos_admin_all on public.anime_videos;
create policy anime_videos_admin_all on public.anime_videos
  for all to authenticated
  using (public.is_animora_admin())
  with check (public.is_animora_admin());

-- 3. Storage object policies for the 'episodes' bucket.
drop policy if exists episodes_public_read on storage.objects;
create policy episodes_public_read on storage.objects
  for select using (bucket_id = 'episodes');

drop policy if exists episodes_admin_insert on storage.objects;
create policy episodes_admin_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'episodes' and public.is_animora_admin());

drop policy if exists episodes_admin_update on storage.objects;
create policy episodes_admin_update on storage.objects
  for update to authenticated
  using (bucket_id = 'episodes' and public.is_animora_admin());

drop policy if exists episodes_admin_delete on storage.objects;
create policy episodes_admin_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'episodes' and public.is_animora_admin());
