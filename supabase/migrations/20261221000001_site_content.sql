-- AIE: the last fixed texts move into the database (user request 2026-12-18: "everything from the
-- admin login, not code"). Run after 20261220000001. Safe to run twice.
--   1. leaders: the Chairman and the Managing Director on the About page (name, role, degrees,
--      paragraphs, photo). Photos go in Storage > site-media > leaders/.
--   2. settings: mission, vision and the four highlights on the About page.
--   3. diploma_schemes: the Diploma schemes on Programs (C24, C26) and the semesters each offers.
--   4. levels.timings: which timings each level offers on Programs (night = tuition,
--      day = day college, job = job-skill batch). One timing = it is not asked, the ticket takes it.
--   5. home_lines: the four line cards on the Home page.
-- The website keeps working before this runs (it uses the same values built in).

-- ---------------------------------------------------------------- 1. leaders
create table if not exists public.leaders (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 3 and 80),
  role text not null check (char_length(role) between 2 and 60),
  qualification text check (char_length(qualification) <= 80),
  bio text[] not null default '{}',                     -- paragraphs, in order
  photo text check (photo ~ '^[A-Za-z0-9._/-]+$'),      -- file in the site-media bucket, e.g. leaders/salman-ahmed.jpg
  photo_alt text check (char_length(photo_alt) <= 200),
  sort_order int not null default 0,
  published boolean not null default true,
  updated_at timestamptz not null default now()
);
drop trigger if exists leaders_touch on public.leaders;
create trigger leaders_touch before update on public.leaders for each row execute function public.touch_updated_at();

alter table public.leaders enable row level security;
drop policy if exists "admins write leaders" on public.leaders;
create policy "admins write leaders" on public.leaders for all to authenticated
  using (public.has_role('admin')) with check (public.has_role('admin'));
drop policy if exists "public reads published leaders" on public.leaders;
create policy "public reads published leaders" on public.leaders for select to anon, authenticated
  using (published or public.has_role('admin'));
grant select on public.leaders to anon, authenticated;
grant insert, update, delete on public.leaders to authenticated; -- RLS: admins only

insert into public.leaders (name, role, qualification, bio, photo, photo_alt, sort_order)
select v.* from (values
  ('Er. Salman Ahmed', 'Chairman', 'DCE, B.E, M.E, (PhD)',
   array[
     'Er. Salman Ahmed is a well-known name in the field of education in Telangana. He did his Diploma at the Government Polytechnic and went on to complete his Graduation and Masters at Osmania University.',
     'His journey in the teaching profession began in 2015, when he established Ahmed’s Institute of Excellence in Hyderabad. In a short period, the institute has become a well-known name in the city. He has motivated and guided thousands of graduates for various competitive exams and has been instrumental in producing top rankers.',
     'He is known for his inspiring and motivating lectures, and has helped many students achieve their dream of a successful career.'
   ],
   'leaders/salman-ahmed.jpg', 'Er. Salman Ahmed writing at the Chairman''s desk at AIE', 1),
  ('Mr. Mohammed Rasool', 'Managing Director', 'DCSE, B.E (CSE), M.Tech',
   array[
     'Mr. Mohammed Rasool is the Managing Director of Ahmed’s Institute of Excellence. He is dedicated to guiding students toward academic success through quality education, practical learning and career-focused training.',
     'With a strong background in Computer Science and Engineering, he focuses on creating a positive learning environment where students can improve their technical skills, confidence and future opportunities.',
     'His vision is to provide modern, industry-oriented education that helps students achieve excellence in academics and in their professional careers.'
   ],
   'leaders/mohammed-rasool.jpg', 'Mr. Mohammed Rasool and a colleague holding a bouquet of flowers', 2)
) as v(name, role, qualification, bio, photo, photo_alt, sort_order)
where not exists (select 1 from public.leaders l where l.name = v.name);

-- Storage for site pictures that are not events or campus (leaders now; more later).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-media', 'site-media', true, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do nothing;

drop policy if exists "public reads site media" on storage.objects;
create policy "public reads site media" on storage.objects for select to anon, authenticated
  using (bucket_id = 'site-media');
drop policy if exists "admins upload site media" on storage.objects;
create policy "admins upload site media" on storage.objects for insert to authenticated
  with check (bucket_id = 'site-media' and public.has_role('admin'));
drop policy if exists "admins change site media" on storage.objects;
create policy "admins change site media" on storage.objects for update to authenticated
  using (bucket_id = 'site-media' and public.has_role('admin'));
drop policy if exists "admins delete site media" on storage.objects;
create policy "admins delete site media" on storage.objects for delete to authenticated
  using (bucket_id = 'site-media' and public.has_role('admin'));

-- ---------------------------------------------------------------- 2. mission, vision, highlights
alter table public.settings
  add column if not exists mission text check (char_length(mission) <= 300),
  add column if not exists vision text check (char_length(vision) <= 300),
  add column if not exists highlights text[];

update public.settings set
  mission = coalesce(mission, 'Accessible, high-quality coaching and practical courses that build skill and confidence.'),
  vision = coalesce(vision, 'A legacy of excellence in education through technology.'),
  highlights = coalesce(highlights, array['Top-quality education', 'Skilled instructors', 'Weekly tests and quizzes', 'Certification courses'])
where id = 1;

-- ---------------------------------------------------------------- 3. Diploma schemes
create table if not exists public.diploma_schemes (
  slug text primary key check (slug ~ '^[a-z0-9]+$'),   -- the same value as subjects.scheme
  label text not null check (char_length(label) between 2 and 20),
  note text check (char_length(note) <= 80),
  semesters jsonb not null,                             -- [{"value": 1, "label": "Semester 1"}, ...]
  sort_order int not null default 0,
  active boolean not null default true,
  updated_at timestamptz not null default now()
);
alter table public.diploma_schemes enable row level security;
drop policy if exists "admins write diploma schemes" on public.diploma_schemes;
create policy "admins write diploma schemes" on public.diploma_schemes for all to authenticated
  using (public.has_role('admin')) with check (public.has_role('admin'));
drop policy if exists "public reads active diploma schemes" on public.diploma_schemes;
create policy "public reads active diploma schemes" on public.diploma_schemes for select to anon, authenticated
  using (active or public.has_role('admin'));
grant select on public.diploma_schemes to anon, authenticated;
grant insert, update, delete on public.diploma_schemes to authenticated;

insert into public.diploma_schemes (slug, label, note, semesters, sort_order) values
  ('c24', 'C24', 'Semesters 1 to 6',
   '[{"value":1,"label":"Semester 1"},{"value":2,"label":"Semester 2"},{"value":3,"label":"Semester 3"},{"value":4,"label":"Semester 4"},{"value":5,"label":"Semester 5"},{"value":6,"label":"Semester 6"}]', 1),
  ('c26', 'C26', 'New scheme · 1st Year, then Semesters 3 to 6',
   '[{"value":1,"label":"1st Year"},{"value":3,"label":"Semester 3"},{"value":4,"label":"Semester 4"},{"value":5,"label":"Semester 5"},{"value":6,"label":"Semester 6"}]', 2)
on conflict (slug) do nothing;

-- ---------------------------------------------------------------- 4. timings per level
alter table public.levels
  add column if not exists timings text[] check (timings <@ array['night', 'day', 'job']);

insert into public.levels (slug, name, sort_order) values ('skill', 'Job Skills', 6)
on conflict (slug) do nothing;

update public.levels set timings = case slug
  when 'degree' then array['day', 'night']
  when 'skill' then array['job']
  else array['night'] end
where timings is null;

-- ---------------------------------------------------------------- 5. Home line cards
create table if not exists public.home_lines (
  key text primary key check (key in ('school', 'inter', 'diploma', 'skill')),  -- the line colour and drawing
  title text not null check (char_length(title) between 2 and 40),
  text text not null check (char_length(text) between 2 and 80),
  href text not null check (href ~ '^/'),
  sort_order int not null default 0,
  updated_at timestamptz not null default now()
);
alter table public.home_lines enable row level security;
drop policy if exists "admins write home lines" on public.home_lines;
create policy "admins write home lines" on public.home_lines for all to authenticated
  using (public.has_role('admin')) with check (public.has_role('admin'));
drop policy if exists "public reads home lines" on public.home_lines;
create policy "public reads home lines" on public.home_lines for select to anon, authenticated using (true);
grant select on public.home_lines to anon, authenticated;
grant insert, update, delete on public.home_lines to authenticated;

insert into public.home_lines (key, title, text, href, sort_order) values
  ('school', 'School', 'SSC, ICSE, CBSE · all subjects', '/programs?level=school', 1),
  ('inter', 'Intermediate', 'MPC, CEC, BiPC · board + EAPCET', '/programs?level=intermediate', 2),
  ('diploma', 'Diploma, B.E & Degree', 'Civil, CSE, Mech, EEE, ECE, AI · Degree', '/programs?level=diploma', 3),
  ('skill', 'Job Skills', 'Python, AutoCAD, ANSYS, E-TABS', '/skills', 4)
on conflict (key) do nothing;
