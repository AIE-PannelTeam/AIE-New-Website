-- AIE: Events, photo albums of events held at the institute (replaces the Results page in the menu).
-- Run AFTER 20261214. Safe to run once.
--
-- HOW THE OFFICE ADDS AN EVENT (until the admin panel exists):
--  1. Table editor > events > Insert row: title, slug (e.g. annual-day-2026), type, held_on, summary.
--  2. Storage > event-photos > create a folder named exactly like the slug > drag the photos in
--     (JPG / PNG / WebP, ideally under 2000 px wide). They appear in file-name order.
--     Optional: put the file name of the best photo in `cover`.
--  3. When everyone in the photos has agreed (a guardian for under-18s), tick photos_cleared,
--     then tick published. The page updates within 5 minutes.

create table public.events (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{3,80}$'),          -- also the photo folder name
  title text not null check (char_length(title) between 3 and 90),
  type text not null default 'other'
    check (type in ('workshop', 'seminar', 'guest_lecture', 'celebration', 'competition', 'sports', 'orientation', 'other')),
  held_on date not null,
  ended_on date check (ended_on is null or ended_on >= held_on),          -- for events over several days
  branch_id uuid references public.branches (id) on delete set null,
  summary text check (char_length(summary) <= 400),                      -- 1-3 lines, what happened
  cover text check (cover ~ '^[^/]+$'),                                  -- file name inside the folder
  photos_cleared boolean not null default false,                         -- everyone in the photos agreed
  published boolean not null default false,
  updated_at timestamptz not null default now(),
  constraint events_publish_needs_clearance check (not published or photos_cleared)
);

create index events_held_on_idx on public.events (held_on desc) where published;
create trigger events_touch before update on public.events for each row execute function public.touch_updated_at();

alter table public.events enable row level security;
create policy "admins write events" on public.events for all to authenticated
  using (public.has_role('admin')) with check (public.has_role('admin'));
create policy "public reads published events" on public.events for select to anon, authenticated
  using (published or public.has_role('admin'));
revoke all on public.events from anon;
grant select (id, slug, title, type, held_on, ended_on, branch_id, summary, cover, published) on public.events to anon;

-- ---------------------------------------------------------------- photo storage
-- Public bucket: photos can be viewed and listed by anyone (only folders of published events are
-- ever linked from the site). Only admins (or the dashboard) can upload, change or delete.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('event-photos', 'event-photos', true, 8388608, array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do nothing;

create policy "public lists event photos" on storage.objects for select to anon, authenticated
  using (bucket_id = 'event-photos');
create policy "admins upload event photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'event-photos' and public.has_role('admin'));
create policy "admins change event photos" on storage.objects for update to authenticated
  using (bucket_id = 'event-photos' and public.has_role('admin'));
create policy "admins delete event photos" on storage.objects for delete to authenticated
  using (bucket_id = 'event-photos' and public.has_role('admin'));

-- No seed: events and photos come from the office.
