-- AIE: Skill Courses (Prompt 04) + Career Guidance (Prompt 05).
-- Run AFTER 20261210, 20261211 and 20261212. Safe to run once.

-- ================================================================ SKILL COURSES
-- syllabus_by_week (already exists) holds: [{"title": "HTML basics", "topics": ["Tags", "Forms"]}, ...]
-- The LAST week's title is shown on the card as "Week N: {final project}".
alter table public.skill_courses
  add column slug text unique check (slug ~ '^[a-z0-9-]+$'),
  add column tools text[] not null default '{}',
  add column eligibility text check (char_length(eligibility) <= 300),
  add constraint skill_courses_weeks_is_array check (jsonb_typeof(syllabus_by_week) = 'array');

update public.skill_courses s set slug = v.slug
from (values
  ('HTML & CSS', 'html-css'), ('Python & Java', 'python-java'), ('MySQL & PHP', 'mysql-php'),
  ('Web Designing', 'web-designing'), ('AutoCAD BIM', 'autocad-bim'), ('E-TABS', 'e-tabs'),
  ('Quantity Survey', 'quantity-survey'), ('Total Station Survey', 'total-station-survey'),
  ('AutoCAD 2D/3D', 'autocad-2d-3d'), ('ANSYS', 'ansys'), ('HVAC', 'hvac'), ('MEP', 'mep')
) as v(name, slug)
where s.name = v.name and s.slug is null;

-- A batch can belong to one skill course (type 'job_skill'): gives "next batch" date, timing, branch.
alter table public.batches
  add column skill_course_id uuid references public.skill_courses (id) on delete cascade;
create index batches_skill_course_idx on public.batches (skill_course_id) where active;

-- Office-editable lines (null = hidden on the site)
alter table public.settings
  add column certificate_note text check (char_length(certificate_note) <= 200),     -- when the certificate is given
  add column skills_project_photo_url text check (skills_project_photo_url ~ '^https://'), -- student project photo
  add column counselling_url text check (counselling_url ~ '^https://');             -- official counselling site

-- ================================================================ CAREER GUIDANCE
-- Constellation nodes. x / y / r are in an 840 x 620 drawing. links = slugs this node is joined to.
-- Content (study / roles / after) is shown only when content_published (after faculty review).
-- Never put salary numbers or "demand" claims here without a source and year.
create table public.career_branches (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null check (char_length(name) between 2 and 40),   -- short, on the star: "CSE"
  full_name text check (char_length(full_name) between 2 and 80),  -- panel heading: "Computer Science"
  category text not null check (category in ('software', 'core', 'emerging')),
  x smallint not null check (x between 0 and 840),
  y smallint not null check (y between 0 and 620),
  r smallint not null default 34 check (r between 20 and 70),
  links text[] not null default '{}',
  study text[] not null default '{}',
  roles text[] not null default '{}',
  after_btech text[] not null default '{}',
  content_published boolean not null default false,
  sort_order int not null default 0,
  active boolean not null default true,
  updated_at timestamptz not null default now()
);

-- EAPCET counselling steps; help = the 2-line tip shown when a step is opened.
create table public.counselling_steps (
  id bigint generated always as identity primary key,
  title text not null check (char_length(title) between 2 and 60),
  help text check (char_length(help) <= 300),
  sort_order int not null default 0,
  active boolean not null default true,
  updated_at timestamptz not null default now()
);

-- Documents bag. Ticks live only in the visitor's browser; nothing is uploaded or sent.
create table public.counselling_documents (
  id bigint generated always as identity primary key,
  name text not null unique check (char_length(name) between 2 and 60),
  sort_order int not null default 0,
  active boolean not null default true,
  updated_at timestamptz not null default now()
);

create trigger career_branches_touch before update on public.career_branches for each row execute function public.touch_updated_at();
create trigger counselling_steps_touch before update on public.counselling_steps for each row execute function public.touch_updated_at();
create trigger counselling_documents_touch before update on public.counselling_documents for each row execute function public.touch_updated_at();

alter table public.career_branches enable row level security;
alter table public.counselling_steps enable row level security;
alter table public.counselling_documents enable row level security;

create policy "admins write career branches" on public.career_branches for all to authenticated
  using (public.has_role('admin')) with check (public.has_role('admin'));
create policy "admins write counselling steps" on public.counselling_steps for all to authenticated
  using (public.has_role('admin')) with check (public.has_role('admin'));
create policy "admins write counselling documents" on public.counselling_documents for all to authenticated
  using (public.has_role('admin')) with check (public.has_role('admin'));

create policy "public reads active career branches" on public.career_branches for select to anon, authenticated
  using (active or public.has_role('admin'));
create policy "public reads active counselling steps" on public.counselling_steps for select to anon, authenticated
  using (active or public.has_role('admin'));
create policy "public reads active counselling documents" on public.counselling_documents for select to anon, authenticated
  using (active or public.has_role('admin'));

revoke all on public.career_branches, public.counselling_steps, public.counselling_documents from anon;
grant select on public.career_branches, public.counselling_steps, public.counselling_documents to anon;

-- ---------------------------------------------------------------- seed (only what Prompt 05 gives)
-- Positions + links from the prompt. Only CSE has content (given in the prompt); the rest
-- show "Guide coming soon" until faculty add and publish theirs. Categories: office to confirm.
insert into public.career_branches (slug, name, category, x, y, r, links, sort_order) values
  ('cse',          'CSE',          'software', 390, 270, 58, '{it,ai-ml,data-science,ece,mechanical}', 1),
  ('it',           'IT',           'software', 190, 150, 34, '{cse}', 2),
  ('ai-ml',        'AI & ML',      'emerging', 580, 130, 40, '{cse,aeronautical}', 3),
  ('data-science', 'Data Science', 'emerging', 660, 320, 36, '{cse}', 4),
  ('ece',          'ECE',          'core',     160, 370, 42, '{cse,eee,iot}', 5),
  ('eee',          'EEE',          'core',     320, 500, 34, '{ece,mechanical}', 6),
  ('mechanical',   'Mechanical',   'core',     540, 470, 44, '{eee,civil,cse}', 7),
  ('civil',        'Civil',        'core',     720, 520, 40, '{mechanical}', 8),
  ('iot',          'IoT',          'emerging',  90, 540, 28, '{ece}', 9),
  ('aeronautical', 'Aeronautical', 'core',     740, 180, 28, '{ai-ml}', 10)
on conflict (slug) do nothing;

update public.career_branches set
  study = '{Programming,"Data Structures",DBMS,Networks,OS}',
  roles = '{Developer,"Data Analyst","Cloud Engineer",Tester}',
  after_btech = '{"M.Tech (GATE)","MBA (CAT)","MS abroad","PSU jobs"}',
  content_published = true
where slug = 'cse' and not content_published;

insert into public.counselling_steps (title, sort_order)
select t, o from (values
  ('Pay fee', 1), ('Slot booking', 2), ('Certificate verification', 3), ('Candidate registration', 4),
  ('Option entry', 5), ('Print saved options', 6), ('Log out properly', 7)
) as v(t, o)
where not exists (select 1 from public.counselling_steps);

insert into public.counselling_documents (name, sort_order) values
  ('SSC marks memo', 1), ('Inter / Diploma memo', 2), ('EAPCET hall ticket', 3), ('EAPCET rank card', 4),
  ('Residence certificate', 5), ('Caste certificate', 6), ('Income certificate', 7), ('PH certificate', 8),
  ('Aadhaar card', 9), ('Passport photos', 10), ('Bank passbook', 11), ('Transfer certificate', 12)
on conflict (name) do nothing;

-- Standard full names of the branches (panel heading)
update public.career_branches b set full_name = v.full_name
from (values
  ('cse', 'Computer Science'), ('it', 'Information Technology'),
  ('ai-ml', 'Artificial Intelligence & Machine Learning'), ('data-science', 'Data Science'),
  ('ece', 'Electronics & Communication'), ('eee', 'Electrical & Electronics'),
  ('mechanical', 'Mechanical Engineering'), ('civil', 'Civil Engineering'),
  ('iot', 'Internet of Things'), ('aeronautical', 'Aeronautical Engineering')
) as v(slug, full_name)
where b.slug = v.slug and b.full_name is null;

notify pgrst, 'reload schema';
