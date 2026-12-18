-- AIE: About & Faculty (Prompt 06) + Results & Notices (Prompt 07).
-- Run AFTER 20261210 … 20261213. Safe to run once.

-- ================================================================ ABOUT & FACULTY
-- Hero photo ("Chairman with students"). Null = a plain frame, never a stock photo.
alter table public.settings
  add column about_photo_url text check (about_photo_url ~ '^https://');

-- One row per teacher. sort_order = order on the wall (the office can change it).
-- photo_url may only be set once photo_consent is true (no consent = initials avatar).
-- topics = 2-3 "Ask me about" lines the TEACHER gives; empty = the card does not flip.
-- profile_consent = may appear in Google's structured data (Person JSON-LD).
create table public.faculty (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 60),
  role text not null check (char_length(role) between 2 and 60),
  qualification text check (char_length(qualification) <= 80),
  department text not null check (department in ('cse', 'mechanical', 'civil', 'ece', 'inter')),
  photo_url text check (photo_url ~ '^https://'),
  photo_consent boolean not null default false,
  topics text[] not null default '{}' check (cardinality(topics) <= 3),
  profile_consent boolean not null default false,
  sort_order int not null default 0,
  active boolean not null default true,
  updated_at timestamptz not null default now(),
  constraint faculty_photo_needs_consent check (photo_url is null or photo_consent)
);

create trigger faculty_touch before update on public.faculty for each row execute function public.touch_updated_at();
alter table public.faculty enable row level security;
create policy "admins write faculty" on public.faculty for all to authenticated
  using (public.has_role('admin')) with check (public.has_role('admin'));
create policy "public reads active faculty" on public.faculty for select to anon, authenticated
  using (active or public.has_role('admin'));
revoke all on public.faculty from anon;
grant select on public.faculty to anon;

-- Seed: the list in Prompt 06 (office to verify). No photos, no topics, no profile consent yet.
insert into public.faculty (name, role, qualification, department, sort_order)
select * from (values
  ('Mr. Mohammed Rasool', 'Managing Director', 'DCSE, B.E (CSE), M.Tech', 'cse', 1),
  ('Mr. Ghouse Ahmed', 'Mechanical HOD', 'DME, B.E, M.Tech', 'mechanical', 2),
  ('Mr. Wajid', 'CSE Incharge', 'B.E, M.E (CSE)', 'cse', 3),
  ('Mr. Affan', 'Intermediate Incharge', 'B.Tech, M.Sc (Mech)', 'inter', 4),
  ('Mr. Mohd Sultan', 'Civil Faculty', 'B.E, M.Tech (Civil)', 'civil', 5),
  ('Mr. Abdul Rahman', 'Mathematics', 'B.Tech (ME)', 'inter', 6),
  ('Mr. Shafi Ullah', 'AutoCAD / BIM', 'B.E (Civil)', 'civil', 7),
  ('Mr. Mohammed Aman', 'CSE Faculty', 'DCSE, B.E (CSE)', 'cse', 8)
) as v(name, role, qualification, department, sort_order)
where not exists (select 1 from public.faculty);

-- ================================================================ RESULTS: OFFICIAL BOARD LINKS
-- url = the OFFICIAL results page, typed by the office. Null = "LINK SOON" (not clickable).
-- status null = nothing shown (no guessing).
create table public.result_boards (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[a-z0-9-]+$'),
  name text not null check (char_length(name) between 2 and 40),
  what text not null check (char_length(what) between 2 and 40),
  url text check (url ~ '^https://'),
  status text check (status in ('live', 'awaited', 'closed')),
  sort_order int not null default 0,
  active boolean not null default true,
  updated_at timestamptz not null default now()
);

create trigger result_boards_touch before update on public.result_boards for each row execute function public.touch_updated_at();
alter table public.result_boards enable row level security;
create policy "admins write result boards" on public.result_boards for all to authenticated
  using (public.has_role('admin')) with check (public.has_role('admin'));
create policy "public reads active result boards" on public.result_boards for select to anon, authenticated
  using (active or public.has_role('admin'));
revoke all on public.result_boards from anon;
grant select on public.result_boards to anon;

insert into public.result_boards (code, name, what, sort_order) values
  ('ou', 'Osmania University', 'B.E semester results', 1),
  ('jntuh', 'JNTU Hyderabad', 'B.Tech semester results', 2),
  ('sbtet', 'SBTET Telangana', 'Diploma results', 3),
  ('tgbie', 'TG BIE', 'Intermediate results', 4),
  ('bse', 'BSE Telangana', 'SSC results', 5)
on conflict (code) do nothing;

-- ================================================================ RESULTS: AIE TEST SCORES (private)
-- Entered by the office. NOBODY outside the office can read these tables directly:
-- the only public way in is lookup_result(), which needs ID + date of birth + last 4 mobile digits.
-- Only the LAST 4 digits of the mobile are stored here (all the check needs).
create table public.students (
  id uuid primary key default gen_random_uuid(),
  aie_id text not null unique check (aie_id ~ '^[A-Za-z0-9/-]{3,30}$'),
  hall_ticket text unique check (hall_ticket ~ '^[A-Za-z0-9/-]{3,30}$'),
  name text not null check (char_length(name) between 2 and 80),
  batch text check (char_length(batch) <= 60),
  dob date not null,
  mobile_last4 text not null check (mobile_last4 ~ '^[0-9]{4}$'),
  active boolean not null default true,
  updated_at timestamptz not null default now()
);

create table public.test_scores (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id) on delete cascade,
  test_date date not null,
  subject text not null check (char_length(subject) between 1 and 60),
  marks numeric(6, 2) not null check (marks >= 0),
  max_marks numeric(6, 2) not null check (max_marks > 0),
  batch_rank int check (batch_rank > 0),
  published boolean not null default true,
  updated_at timestamptz not null default now(),
  constraint test_scores_marks_le_max check (marks <= max_marks)
);
create index test_scores_student_idx on public.test_scores (student_id, test_date desc);

-- Failed tries, per student ID and per visitor (hashed IP). 5 fails in 15 min = locked 15 min.
create table public.result_lookup_attempts (
  key text primary key,
  fails int not null default 0,
  first_fail_at timestamptz,
  locked_until timestamptz
);

create trigger students_touch before update on public.students for each row execute function public.touch_updated_at();
create trigger test_scores_touch before update on public.test_scores for each row execute function public.touch_updated_at();

alter table public.students enable row level security;
alter table public.test_scores enable row level security;
alter table public.result_lookup_attempts enable row level security;
create policy "admins manage students" on public.students for all to authenticated
  using (public.has_role('admin')) with check (public.has_role('admin'));
create policy "admins manage test scores" on public.test_scores for all to authenticated
  using (public.has_role('admin')) with check (public.has_role('admin'));
-- result_lookup_attempts: no policies at all (only lookup_result() touches it).
revoke all on public.students, public.test_scores, public.result_lookup_attempts from anon, authenticated;
grant select, insert, update, delete on public.students, public.test_scores to authenticated; -- RLS: admins only

-- Returns {"status":"ok", name, batch, scores[]} | {"status":"failed"} | {"status":"locked"}.
-- "failed" is the SAME for an unknown ID and for wrong details, so IDs cannot be guessed.
create or replace function public.lookup_result(p_id text, p_dob date, p_last4 text, p_client text default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_id text := upper(btrim(coalesce(p_id, '')));
  v_keys text[];
  v_key text;
  v_student public.students%rowtype;
  v_locked boolean := false;
  v_fails int;
begin
  if v_id !~ '^[A-Z0-9/-]{3,30}$' or p_dob is null or coalesce(p_last4, '') !~ '^[0-9]{4}$' then
    return jsonb_build_object('status', 'failed');
  end if;

  v_keys := array['id:' || v_id];
  if p_client ~ '^[a-f0-9]{16,64}$' then
    v_keys := v_keys || ('ip:' || p_client);
  end if;

  if exists (select 1 from public.result_lookup_attempts where key = any (v_keys) and locked_until > now()) then
    return jsonb_build_object('status', 'locked');
  end if;

  select * into v_student from public.students s
  where s.active and (upper(s.aie_id) = v_id or upper(s.hall_ticket) = v_id)
    and s.dob = p_dob and s.mobile_last4 = p_last4
  limit 1;

  if not found then
    foreach v_key in array v_keys loop
      insert into public.result_lookup_attempts as a (key, fails, first_fail_at)
      values (v_key, 1, now())
      on conflict (key) do update set
        fails = case when a.first_fail_at < now() - interval '15 minutes' then 1 else a.fails + 1 end,
        first_fail_at = case when a.first_fail_at < now() - interval '15 minutes' then now() else a.first_fail_at end
      returning fails into v_fails;
      if v_fails >= 5 then
        update public.result_lookup_attempts
          set locked_until = now() + interval '15 minutes', fails = 0, first_fail_at = null
          where key = v_key;
        v_locked := true;
      end if;
    end loop;
    return jsonb_build_object('status', case when v_locked then 'locked' else 'failed' end);
  end if;

  delete from public.result_lookup_attempts where key = 'id:' || v_id;

  return jsonb_build_object(
    'status', 'ok',
    'name', v_student.name,
    'batch', v_student.batch,
    'scores', coalesce((
      select jsonb_agg(jsonb_build_object(
        'date', t.test_date, 'subject', t.subject, 'marks', t.marks, 'max', t.max_marks, 'rank', t.batch_rank
      ) order by t.test_date desc, t.subject)
      from public.test_scores t
      where t.student_id = v_student.id and t.published
    ), '[]'::jsonb)
  );
end;
$$;

revoke all on function public.lookup_result(text, date, text, text) from public;
grant execute on function public.lookup_result(text, date, text, text) to anon, authenticated;

-- ================================================================ RESULTS: TOPPERS
-- A topper can only be published with the student's consent, and for an under-18 also the
-- guardian's consent (the database refuses otherwise). consent_note = where the signed form is kept.
create table public.toppers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 80),
  exam text not null check (char_length(exam) between 2 and 40),
  year smallint not null check (year between 2015 and 2100),
  marks text not null check (char_length(marks) between 1 and 30),   -- as printed on the memo, e.g. "985 / 1000"
  rank smallint not null check (rank between 1 and 50),
  photo_url text check (photo_url ~ '^https://'),
  is_minor boolean not null,
  student_consent_at timestamptz,
  guardian_consent_at timestamptz,
  consent_note text check (char_length(consent_note) <= 200),
  verified boolean not null default false,                           -- marks checked against the memo
  published boolean not null default false,
  updated_at timestamptz not null default now(),
  constraint toppers_unique_rank unique (exam, year, rank),
  constraint toppers_publish_needs_consent check (
    not published or (verified and student_consent_at is not null and (not is_minor or guardian_consent_at is not null))
  )
);

create trigger toppers_touch before update on public.toppers for each row execute function public.touch_updated_at();
alter table public.toppers enable row level security;
create policy "admins write toppers" on public.toppers for all to authenticated
  using (public.has_role('admin')) with check (public.has_role('admin'));
create policy "public reads published toppers" on public.toppers for select to anon, authenticated
  using (published or public.has_role('admin'));
revoke all on public.toppers from anon;
grant select (id, name, exam, year, marks, rank, photo_url, published) on public.toppers to anon;

-- ================================================================ RESULTS: GOOGLE REVIEWS
-- text = copied EXACTLY from Google (never edited). rating = the real star count.
-- Published only with the reviewer's permission on record.
create table public.google_reviews (
  id uuid primary key default gen_random_uuid(),
  author text not null check (char_length(author) between 2 and 60),
  text text not null check (char_length(text) between 2 and 2000),
  rating smallint not null check (rating between 1 and 5),
  review_url text check (review_url ~ '^https://'),
  permission_at timestamptz,
  published boolean not null default false,
  sort_order int not null default 0,
  updated_at timestamptz not null default now(),
  constraint google_reviews_publish_needs_permission check (not published or permission_at is not null)
);

create trigger google_reviews_touch before update on public.google_reviews for each row execute function public.touch_updated_at();
alter table public.google_reviews enable row level security;
create policy "admins write google reviews" on public.google_reviews for all to authenticated
  using (public.has_role('admin')) with check (public.has_role('admin'));
create policy "public reads published google reviews" on public.google_reviews for select to anon, authenticated
  using (published or public.has_role('admin'));
revoke all on public.google_reviews from anon;
grant select (id, author, text, rating, review_url, sort_order, published) on public.google_reviews to anon;
-- No seed: the review text and permission must come from the office.
