-- AIE: Mehdipatnam branch faculty on the Instructors page (user request 2026-12-19).
-- Run after 20261223000001. Safe to run twice.
--   1. faculty.branch_id: the branch a teacher teaches at (shown on the card, and the branch filter).
--      The 2026-2027 list in 20261222000001 is the Malakpet (Chaderghat) branch.
--   2. The Mehdipatnam list, from "Mehdipatnam Faculty Stream-Wise Subjects & Incharge Roles"
--      (academic year 2026-2027, 10 teachers).

-- ---------------------------------------------------------------- 1. branch
alter table public.faculty
  add column if not exists branch_id uuid references public.branches (id) on delete set null;

-- the earlier list: Malakpet (only teachers; office team and leaders belong to no one branch)
update public.faculty f set branch_id = b.id
from public.branches b
where b.slug = 'malakpet' and f.branch_id is null and f.staff = 'teaching'
  and f.slug in ('abdur-rahman', 'mirza', 'wajid', 'shafi-ullah', 'shoieb', 'fahad', 'ghouse-ahmed', 'abdul-rasheed',
                 'faizan', 'mohd-sultan', 'mouzzam', 'sami-bipc', 'muzammil', 'rehan', 'sameer', 'sami-cse');

-- ---------------------------------------------------------------- 2. Mehdipatnam
insert into public.faculty (slug, name, role, qualification, department, subjects, staff, sort_order, branch_id)
select v.slug, v.name, v.role, null, v.department, v.subjects::jsonb, 'teaching', v.ord, b.id
from (values
  ('abdul-waseem', 'Mr. Abdul Waseem', 'Engineering 1st Year Incharge', 'inter',
   '{"engineering": "All Maths (M1, M2, M3, M4, Discrete Maths)", "eapcet": "Maths"}', 30),
  ('mohammed-zaid', 'Mr. Mohammed Zaid', 'SSC Incharge', 'inter',
   '{"school": "Science"}', 31),
  ('mohd-ahmed', 'Mr. Mohd Ahmed', 'Diploma and Engineering Civil Incharge', 'civil',
   '{"diploma": "All Civil subjects"}', 32),
  ('abdul-khader', 'Mr. Abdul Khader (Sufiyan)', 'Diploma 1st Year Incharge', 'inter',
   '{"school": "Maths", "diploma": "Maths"}', 33),
  ('mohd-omer', 'Mr. Mohd Omer', 'Diploma and Engineering Mechanical Incharge', 'mechanical',
   '{"diploma": "All Mechanical subjects"}', 34),
  ('mohammed-fareed', 'Mr. Mohammed Fareed', 'Diploma ECE Incharge', 'ece',
   '{"diploma": "All ECE subjects, BEE, BEEE"}', 35),
  ('mohd-qhizar', 'Mr. Mohd Qhizar', 'Intermediate 2nd Year Incharge', 'inter',
   '{"intermediate": "Maths", "diploma": "Programming"}', 36),
  ('mohd-mohsin', 'Mr. Mohd Mohsin', 'Intermediate 1st Year Incharge', 'inter',
   '{"intermediate": "Physics, Chemistry"}', 37),
  ('mohd-mazhar', 'Mr. Mohd Mazhar', 'CEC Incharge', 'inter',
   '{"intermediate": "CEC, 1st and 2nd Year: Civics, Economics", "eapcet": "Physics"}', 38),
  ('mudassir', 'Dr. Mudassir', 'Chemistry Faculty', 'inter',
   '{"eapcet": "Chemistry"}', 39)
) as v(slug, name, role, department, subjects, ord)
cross join public.branches b
where b.slug = 'mehdipatnam'
on conflict (slug) do update set
  name = excluded.name,
  role = excluded.role,
  department = excluded.department,
  subjects = excluded.subjects,
  staff = excluded.staff,
  sort_order = excluded.sort_order,
  branch_id = excluded.branch_id,
  active = true;
