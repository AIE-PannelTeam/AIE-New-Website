-- AIE: the Results page shows only exams held at the institute.
-- Removes the university / board links (OU, JNTU, SBTET, TG BIE, BSE) completely.
-- Run AFTER 20261215. Safe to run once.
--
-- HOW THE OFFICE PUBLISHES A RESULT (until the admin panel exists), all in the Table editor:
--  1. students > Insert > Import data from CSV (once per student):
--       aie_id,name,batch,dob,mobile_last4            (dob as 2008-01-31)
--  2. aie_exams > Insert row: code (e.g. unit-test-1-mpc), name, audience, held_on.
--     Tick published: the exam shows on /results as AWAITED.
--  3. score_uploads > Insert > Import data from CSV (one line per student and subject):
--       aie_id,exam_code,subject,marks,max_marks,batch_rank      (batch_rank may be empty)
--     The lines are checked and moved to test_scores, so score_uploads always looks empty.
--     Importing a corrected file again replaces the old marks. An unknown student or exam stops the import.
--  4. aie_exams > set status to "out". Every student can now see their own marks at once.
--     Until then nobody can see them. The page updates within a minute or two.

-- ================================================================ REMOVE THE BOARD LINKS
drop table public.result_boards;

-- ================================================================ EXAMS HELD AT AIE (public: name, class, date, status; never marks)
create table public.aie_exams (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[a-z0-9-]{3,60}$'),
  name text not null check (char_length(name) between 2 and 60),          -- e.g. Unit Test 1
  audience text check (char_length(audience) between 2 and 40),           -- e.g. Inter MPC 1st year
  held_on date not null,
  status text not null default 'awaited' check (status in ('awaited', 'out')),
  published boolean not null default false,
  updated_at timestamptz not null default now()
);

create index aie_exams_held_on_idx on public.aie_exams (held_on desc) where published;
create trigger aie_exams_touch before update on public.aie_exams for each row execute function public.touch_updated_at();
alter table public.aie_exams enable row level security;
create policy "admins write aie exams" on public.aie_exams for all to authenticated
  using (public.has_role('admin')) with check (public.has_role('admin'));
create policy "public reads published aie exams" on public.aie_exams for select to anon, authenticated
  using (published or public.has_role('admin'));
revoke all on public.aie_exams from anon;
grant select on public.aie_exams to anon;
grant select, insert, update, delete on public.aie_exams to authenticated; -- RLS: admins only

-- ================================================================ MARKS BELONG TO AN EXAM
alter table public.test_scores
  add column exam_id uuid references public.aie_exams (id) on delete cascade,
  add constraint test_scores_one_per_subject unique (student_id, exam_id, subject);
create index test_scores_exam_idx on public.test_scores (exam_id);

-- CSV inbox: each line is checked, written to test_scores, and not kept here.
create table public.score_uploads (
  id bigint generated always as identity primary key,
  aie_id text not null,
  exam_code text not null,
  subject text not null,
  marks numeric(6, 2) not null,
  max_marks numeric(6, 2) not null,
  batch_rank int
);
alter table public.score_uploads enable row level security;
create policy "admins upload scores" on public.score_uploads for all to authenticated
  using (public.has_role('admin')) with check (public.has_role('admin'));
revoke all on public.score_uploads from anon, authenticated;
grant select, insert on public.score_uploads to authenticated; -- RLS: admins only

-- Runs with the caller's own rights, so only people who may write test_scores can use it.
create or replace function public.take_score_upload()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_student uuid;
  v_exam public.aie_exams%rowtype;
begin
  select id into v_student from public.students where upper(aie_id) = upper(btrim(new.aie_id)) limit 1;
  if v_student is null then
    raise exception 'No student with AIE ID "%". Add the student first.', new.aie_id;
  end if;
  select * into v_exam from public.aie_exams where code = lower(btrim(new.exam_code));
  if not found then
    raise exception 'No exam with code "%". Add it in aie_exams first.', new.exam_code;
  end if;

  insert into public.test_scores as t (student_id, exam_id, test_date, subject, marks, max_marks, batch_rank)
  values (v_student, v_exam.id, v_exam.held_on, btrim(new.subject), new.marks, new.max_marks, new.batch_rank)
  on conflict (student_id, exam_id, subject) do update
    set marks = excluded.marks, max_marks = excluded.max_marks, batch_rank = excluded.batch_rank, test_date = excluded.test_date;
  return null; -- nothing stays in score_uploads
end;
$$;
revoke all on function public.take_score_upload() from public;

create trigger score_uploads_take before insert on public.score_uploads
  for each row execute function public.take_score_upload();

-- ================================================================ LOOKUP: adds the exam name, hides marks until the exam is "out"
-- Same checks and lock rules as 20261214000001_about_results.sql.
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
        'date', coalesce(e.held_on, t.test_date), 'exam', e.name, 'subject', t.subject,
        'marks', t.marks, 'max', t.max_marks, 'rank', t.batch_rank
      ) order by coalesce(e.held_on, t.test_date) desc, e.name, t.subject)
      from public.test_scores t
      left join public.aie_exams e on e.id = t.exam_id
      where t.student_id = v_student.id and t.published
        and (t.exam_id is null or (e.published and e.status = 'out'))
    ), '[]'::jsonb)
  );
end;
$$;

-- ================================================================ GOOGLE PROFILE LINK
-- The institute's own "Reviews" link from Google Business. Empty = a Google Maps search for the institute.
alter table public.settings
  add column google_reviews_url text check (google_reviews_url ~ '^https://');
