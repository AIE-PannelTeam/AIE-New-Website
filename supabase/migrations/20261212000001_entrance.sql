-- AIE: Entrance Exams page (Prompt 03).
-- Tables: dpp_questions (free daily question), chapters (heat map).
-- RLS: the public reads ONLY faculty-verified questions whose day has come (IST),
-- and active chapters. Admins manage both; faculty may also manage questions.
-- Exam date and full-course fee stay in public.exams (null = "to be announced" / "Fee on request").

-- ---------------------------------------------------------------- daily practice questions
-- Maths inside $...$ is typeset with KaTeX on the server.
create table public.dpp_questions (
  id bigint generated always as identity primary key,
  exam_code text not null references public.exams (code) on update cascade on delete cascade,
  subject text not null check (char_length(subject) between 2 and 40),
  topic text not null check (char_length(topic) between 2 and 80),
  question text not null check (char_length(question) between 5 and 600),
  options text[] not null check (array_length(options, 1) = 4),
  correct_index smallint not null check (correct_index between 0 and 3),
  hint text check (char_length(hint) <= 400),
  solution text not null check (char_length(solution) between 2 and 800),
  publish_on date not null,               -- the IST day it becomes "today's DPP"
  verified boolean not null default false, -- faculty check; unverified never reaches the site
  verified_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index dpp_questions_today_idx on public.dpp_questions (exam_code, publish_on desc) where verified;

-- ---------------------------------------------------------------- chapter heat map
-- priority: 3 = study first, 2 = next, 1 = later, null = not set yet
-- (null everywhere => equal tiles without badges, so no made-up ranking).
create table public.chapters (
  id uuid primary key default gen_random_uuid(),
  exam_code text not null references public.exams (code) on update cascade on delete cascade,
  subject text not null check (char_length(subject) between 2 and 40),
  name text not null check (char_length(name) between 2 and 80),
  priority smallint check (priority between 1 and 3),
  subtopics text[] not null default '{}',
  notes_url text check (notes_url ~ '^(https://|/)'),
  practice_url text check (practice_url ~ '^(https://|/)'),
  sort_order int not null default 0,
  active boolean not null default true,
  updated_at timestamptz not null default now(),
  unique (exam_code, subject, name)
);
create index chapters_exam_idx on public.chapters (exam_code, subject) where active;

-- ---------------------------------------------------------------- triggers + RLS
create trigger dpp_questions_touch before update on public.dpp_questions for each row execute function public.touch_updated_at();
create trigger chapters_touch before update on public.chapters for each row execute function public.touch_updated_at();

alter table public.dpp_questions enable row level security;
alter table public.chapters enable row level security;

create policy "staff manage dpp questions" on public.dpp_questions for all to authenticated
  using (public.has_role('admin') or public.has_role('faculty'))
  with check (public.has_role('admin') or public.has_role('faculty'));
create policy "public reads verified dpp of today or earlier" on public.dpp_questions for select to anon, authenticated
  using (
    public.has_role('admin') or public.has_role('faculty')
    or (verified and publish_on <= (now() at time zone 'Asia/Kolkata')::date)
  );

create policy "admins write chapters" on public.chapters for all to authenticated
  using (public.has_role('admin')) with check (public.has_role('admin'));
create policy "public reads active chapters" on public.chapters for select to anon, authenticated
  using (active or public.has_role('admin'));

revoke all on public.dpp_questions, public.chapters from anon;
grant select on public.dpp_questions, public.chapters to anon;

-- ---------------------------------------------------------------- seed (only what Prompt 03 gives)
-- The one sample question written in Prompt 03; answer checked: |adj A| = |A|^(n-1) = 2^2 = 4.
insert into public.dpp_questions
  (exam_code, subject, topic, question, options, correct_index, hint, solution, publish_on, verified)
select 'tg-eapcet', 'Maths', 'Matrices',
  'A is a $3 \times 3$ matrix with $|A| = 2$. Then $|\operatorname{adj} A| = ?$',
  array['$2$', '$4$', '$8$', '$16$'], 1,
  'For an $n \times n$ matrix, $|\operatorname{adj} A| = |A|^{n-1}$.',
  '$n = 3$, so $|\operatorname{adj} A| = 2^2 = 4$.',
  date '2026-12-12', true
where exists (select 1 from public.exams where code = 'tg-eapcet')
  and not exists (select 1 from public.dpp_questions where exam_code = 'tg-eapcet');

-- Maths chapter names from Prompt 03. Priority left empty until the office fills
-- it from AIE's weightage blueprint.
insert into public.chapters (exam_code, subject, name, sort_order)
select 'tg-eapcet', 'Maths', c.name, c.ord
from (values
  ('Integration', 1), ('Vectors', 2), ('Probability', 3), ('Matrices', 4), ('Limits', 5),
  ('Differential Equations', 6), ('Complex Numbers', 7), ('Circles', 8), ('Trigonometry', 9), ('Parabola', 10)
) as c(name, ord)
where exists (select 1 from public.exams where code = 'tg-eapcet')
on conflict (exam_code, subject, name) do nothing;

notify pgrst, 'reload schema';
