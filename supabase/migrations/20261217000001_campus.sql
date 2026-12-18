-- AIE: Campus Life (Prompt 08), photos and videos for /campus.
-- Run AFTER 20261216. Safe to run once.
--
-- HOW THE OFFICE ADDS A PHOTO (until the admin panel exists):
--  1. Storage > campus-media > upload the file (JPG / PNG / WebP, ideally under 2000 px wide).
--  2. Table editor > campus_media > Insert row: file = the exact file name, alt = what is in the photo.
--     - For a train window: window_slot 1 entrance gate, 2 classroom, 3 computer lab, 4 drawing / CAD,
--       5 test hall, 6 night tuition (7 and 8 are optional extra windows). Untick in_moments if it
--       should only be in the window.
--     - For the Moments grid: category classes / labs / events, caption, taken_on.
--  3. When everyone in it has agreed (a guardian for under-18s), tick consent_ok, then published.
--     The page updates within 5 minutes.
-- VIDEO: kind = video (MP4, ideally under 5 MB); also upload a still picture and put its name in poster,
--     and the length in duration_s.
-- TITLE: tick is_title on one photo or short silent video (under 1.5 MB) to show it inside the big letters.

create table public.campus_media (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'photo' check (kind in ('photo', 'video')),
  file text not null check (file ~ '^[^/]+$'),
  poster text check (poster ~ '^[^/]+$'),
  duration_s int check (duration_s between 1 and 3600),
  alt text not null check (char_length(alt) between 5 and 200),
  caption text check (char_length(caption) <= 120),
  taken_on date,
  category text check (category in ('classes', 'labs', 'events')),
  window_slot smallint check (window_slot between 1 and 8),
  in_moments boolean not null default true,
  is_title boolean not null default false,
  consent_ok boolean not null default false,
  published boolean not null default false,
  sort_order int not null default 0,
  updated_at timestamptz not null default now(),
  constraint campus_media_publish_needs_consent check (not published or consent_ok),
  constraint campus_media_video_needs_poster check (kind = 'photo' or (poster is not null and duration_s is not null)),
  constraint campus_media_window_is_photo check (window_slot is null or kind = 'photo'),
  constraint campus_media_moment_needs_category check (not published or not in_moments or category is not null)
);

create unique index campus_media_one_per_window on public.campus_media (window_slot) where published;
create unique index campus_media_one_title on public.campus_media (is_title) where published and is_title;
create trigger campus_media_touch before update on public.campus_media for each row execute function public.touch_updated_at();

alter table public.campus_media enable row level security;
create policy "admins write campus media" on public.campus_media for all to authenticated
  using (public.has_role('admin')) with check (public.has_role('admin'));
create policy "public reads published campus media" on public.campus_media for select to anon, authenticated
  using (published or public.has_role('admin'));
revoke all on public.campus_media from anon;
grant select (id, kind, file, poster, duration_s, alt, caption, taken_on, category, window_slot, in_moments, is_title, published, sort_order)
  on public.campus_media to anon;
grant select, insert, update, delete on public.campus_media to authenticated; -- RLS: admins only

-- Public bucket: files open by link. Only admins (or the dashboard) can upload, change or delete.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('campus-media', 'campus-media', true, 20971520,
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'video/mp4', 'video/webm'])
on conflict (id) do nothing;

create policy "admins read campus files" on storage.objects for select to authenticated
  using (bucket_id = 'campus-media' and public.has_role('admin'));
create policy "admins upload campus files" on storage.objects for insert to authenticated
  with check (bucket_id = 'campus-media' and public.has_role('admin'));
create policy "admins change campus files" on storage.objects for update to authenticated
  using (bucket_id = 'campus-media' and public.has_role('admin'));
create policy "admins delete campus files" on storage.objects for delete to authenticated
  using (bucket_id = 'campus-media' and public.has_role('admin'));

-- No seed: photos and videos come from the office.
