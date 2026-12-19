-- AIE: course + branch filter for "AIE toppers" on the Results page (user request 2026-12-19).
-- Run after 20261222000001. Safe to run twice.
--
-- How the office adds a topper (Table Editor -> toppers):
--   course  = diploma | intermediate | ecet | eapcet
--   branch  = the branch's short key as on the Programs page (Table Editor -> streams -> slug):
--             Diploma and ECET: cse, civil, mechanical, eee, ece, ai
--             Intermediate: mpc, cec, bipc      EAPCET: mpc (Engineering), bipc (Agriculture & Pharmacy)
--             leave empty for a topper of the whole course
--   rank    = rank within that exam, year, course and branch (1, 2, 3 make the podium)
--   then tick verified, fill student_consent_at (and guardian_consent_at if under 18), then published.
-- A topper is published only with a course.

alter table public.toppers
  add column if not exists course text check (course in ('diploma', 'intermediate', 'ecet', 'eapcet')),
  add column if not exists branch text check (branch ~ '^[a-z0-9-]{1,40}$');

-- the same rank may now exist once per course + branch (e.g. rank 1 in Diploma CSE and in Diploma Civil)
alter table public.toppers drop constraint if exists toppers_unique_rank;
alter table public.toppers drop constraint if exists toppers_unique_rank_branch;
alter table public.toppers
  add constraint toppers_unique_rank_branch unique nulls not distinct (exam, year, course, branch, rank);

-- new and changed rows need a course to be published; rows already there are left as they are
alter table public.toppers drop constraint if exists toppers_publish_needs_course;
alter table public.toppers
  add constraint toppers_publish_needs_course check (not published or course is not null) not valid;

grant select (course, branch) on public.toppers to anon;
