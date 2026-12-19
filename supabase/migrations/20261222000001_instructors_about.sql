-- AIE: Instructors page + About page about the institute (user request 2026-12-18).
-- Run after 20261221000001. Safe to run twice.
--   1. faculty: a short key (slug), the subjects each teacher takes per stream, and staff type
--      (teaching / office / leader). Filled from "Faculty Stream-Wise Subjects & Incharge Roles"
--      (academic year 2026-2027, 19 people). Teachers who are not in that list are switched off
--      (not deleted).
--   2. settings: the About page texts, from the institute's official website (ahmedsinstitute.in):
--      tagline, "About us" paragraphs, highlight descriptions, the career-building paragraph,
--      and the official mission and vision wording.

-- ---------------------------------------------------------------- 1. faculty
alter table public.faculty
  add column if not exists slug text unique check (slug ~ '^[a-z0-9-]+$'),
  -- {"school": "...", "intermediate": "...", "diploma": "...", "engineering": "...", "eapcet": "...", "courses": "..."}
  add column if not exists subjects jsonb not null default '{}'::jsonb check (jsonb_typeof(subjects) = 'object'),
  add column if not exists staff text not null default 'teaching' check (staff in ('teaching', 'office', 'leader'));

-- rows that already exist get their key, so the list below updates them instead of adding twins
update public.faculty set slug = 'mohammed-rasool' where slug is null and name = 'Mr. Mohammed Rasool';
update public.faculty set slug = 'ghouse-ahmed' where slug is null and name = 'Mr. Ghouse Ahmed';
update public.faculty set slug = 'wajid' where slug is null and name = 'Mr. Wajid';
update public.faculty set slug = 'mohd-sultan' where slug is null and name = 'Mr. Mohd Sultan';
update public.faculty set slug = 'abdur-rahman' where slug is null and name = 'Mr. Abdul Rahman';
update public.faculty set slug = 'shafi-ullah' where slug is null and name = 'Mr. Shafi Ullah';
update public.faculty set slug = 'mohammed-aman' where slug is null and name = 'Mr. Mohammed Aman';

insert into public.faculty (slug, name, role, qualification, department, subjects, staff, sort_order)
values
  ('mohammed-rasool', 'Mr. Mohammed Rasool', 'Managing Director', 'DCSE, B.E (CSE), M.Tech', 'cse', '{}', 'leader', 0),
  ('abdur-rahman', 'Mr. Abdur Rahman', 'Engineering 1st Year Incharge', 'B.Tech (ME)', 'inter',
   '{"engineering": "All Maths (M1, M2, M3, M4, Discrete Maths)", "eapcet": "Maths"}', 'teaching', 1),
  ('mirza', 'Mr. Mirza', 'SSC Incharge', null, 'inter',
   '{"school": "Maths"}', 'teaching', 2),
  ('wajid', 'Mr. Wajid', 'Intermediate 2nd Year Incharge', 'B.E, M.E (CSE)', 'cse',
   '{"intermediate": "2nd Year: Maths 2A, 2B", "engineering": "PPS, CNS, CS, PPL, Java, Data Structures and more CSE subjects"}', 'teaching', 3),
  ('shafi-ullah', 'Mr. Shafi Ullah', 'Civil Engineering Courses Incharge', 'B.E (Civil)', 'civil',
   '{"courses": "Civil courses: AutoCAD, Revit"}', 'teaching', 4),
  ('shoieb', 'Mr. Shoieb', 'Diploma 1st Year Incharge', null, 'inter',
   '{"diploma": "Physics, Chemistry, Computer Programming (Python), two 4th-semester subjects"}', 'teaching', 5),
  ('fahad', 'Mr. Fahad', 'Diploma ECE Incharge, TOSS Incharge', null, 'ece',
   '{"school": "Social", "diploma": "All ECE subjects, BEE, BEEE", "engineering": "EDC, Embedded Systems and more ECE subjects"}', 'teaching', 6),
  ('ghouse-ahmed', 'Mr. Ghouse Ahmed', 'Diploma and Engineering Mechanical Incharge', 'DME, B.E, M.Tech', 'mechanical',
   '{"diploma": "All Mechanical subjects", "engineering": "All Mechanical subjects, BEE, OR"}', 'teaching', 7),
  ('abdul-rasheed', 'Mr. Abdul Rasheed', 'Physics Faculty', null, 'inter',
   '{"eapcet": "Physics"}', 'teaching', 8),
  ('faizan', 'Mr. Faizan', 'Intermediate 1st Year Incharge', null, 'inter',
   '{"intermediate": "1st and 2nd Year: Physics, Chemistry", "engineering": "Physics, Chemistry"}', 'teaching', 9),
  ('mohd-sultan', 'Mr. Mohd Sultan', 'Diploma and Engineering Civil Incharge', 'B.E, M.Tech (Civil)', 'civil',
   '{"diploma": "All Civil subjects", "engineering": "All Civil subjects, Strength of Materials, Fluid Mechanics"}', 'teaching', 10),
  ('mouzzam', 'Mr. Mouzzam', 'CEC Incharge', null, 'inter',
   '{"intermediate": "CEC, 1st and 2nd Year: Civics, Economics"}', 'teaching', 11),
  ('sami-bipc', 'Mr. Sami', 'BiPC Incharge', null, 'inter',
   '{"school": "Science", "intermediate": "BiPC, 1st and 2nd Year: Botany, Zoology", "eapcet": "Chemistry"}', 'teaching', 12),
  ('muzammil', 'Mr. Muzammil', 'BCA Incharge', null, 'cse',
   '{"diploma": "CSE subjects", "engineering": "CSE subjects", "courses": "BCA subjects"}', 'teaching', 13),
  ('rehan', 'Mr. Rehan', 'CSE Faculty', null, 'cse',
   '{"engineering": "Automata, ALC, Distributed Systems, Machine Learning and more CSE subjects"}', 'teaching', 14),
  ('sameer', 'Mr. Sameer', 'Mathematics Faculty', null, 'inter',
   '{"intermediate": "1st Year: Maths 1A, 1B", "diploma": "1st Year: Maths", "engineering": "Signals and Systems, EMTL and more ECE subjects", "courses": "BCA Maths"}', 'teaching', 15),
  ('sami-cse', 'Mr. Sami', 'Diploma CSE Incharge', null, 'cse',
   '{"diploma": "All CSE subjects", "engineering": "AI, DBMS, Software Engineering, BDA, CD, DLT and more CSE subjects"}', 'teaching', 16),
  ('mohammed-aman', 'Mr. Mohammed Aman', 'Team Member and Social Media Manager', 'DCSE, B.E (CSE), M.Tech (CSE)', 'cse', '{}', 'office', 20),
  ('mohammed-muzammil', 'Mr. Mohammed Muzammil', 'Administration', null, 'inter', '{}', 'office', 21),
  ('fazil', 'Mr. Fazil', 'Content Associate', null, 'inter', '{}', 'office', 22),
  ('majid', 'Mr. Majid', 'Team Member', null, 'inter', '{}', 'office', 23)
on conflict (slug) do update set
  name = excluded.name,
  role = excluded.role,
  qualification = coalesce(excluded.qualification, public.faculty.qualification),
  department = excluded.department,
  subjects = excluded.subjects,
  staff = excluded.staff,
  sort_order = excluded.sort_order,
  active = true;

-- not in the 2026-2027 list (e.g. Mr. Affan): switched off, not deleted
update public.faculty set active = false where slug is null;

-- ---------------------------------------------------------------- 2. About page texts (official website)
alter table public.settings
  add column if not exists about_tagline text check (char_length(about_tagline) <= 160),
  add column if not exists about_intro text[],
  add column if not exists highlight_notes text[],      -- one line under each highlight, same order
  add column if not exists career_text text check (char_length(career_text) <= 400);

update public.settings set
  about_tagline = coalesce(about_tagline, 'We are a platform where students not just learn but build their career.'),
  about_intro = coalesce(about_intro, array[
    'We at AIE take great pride in welcoming you to one of the best engineering institutes in the Hyderabad region. Since 2015, AIE has guided the careers and lives of many successful engineering aspirants. We follow unique strategies in our teaching so that every student enjoys learning and gains syllabus-level knowledge as well as lifelong learning.',
    'We focus on making the gap between students and the syllabus smaller, to give students the confidence to cross it and achieve academic success. We keep following and improving the most straightforward techniques that let students learn more in less time and remember it for longer. We treat students well and are always ready to help them with their careers and learning.'
  ]),
  highlight_notes = coalesce(highlight_notes, array[
    'A learning experience that gives students the knowledge, skills and competencies they need to succeed in their lives.',
    'Instructors who inspire and motivate students while giving them the knowledge and skills they need to succeed.',
    'We track every student''s progress with weekly tests and quizzes.',
    'Certification courses that show what a student knows and add credibility to their resume.'
  ]),
  career_text = coalesce(career_text, 'AIE is proud to train students and help them achieve their dreams. Our team''s leadership and good decisions have always helped students succeed in their careers and lives.'),
  -- the official wording (the short versions were placeholders)
  mission = case when mission is null or mission = 'Accessible, high-quality coaching and practical courses that build skill and confidence.'
    then 'To provide accessible and high-quality coaching and practical courses that equip students with the skills, knowledge and confidence to excel in entrance exams, engineering subjects and practical fields, fostering a generation of skilled professionals for the nation''s progress.'
    else mission end,
  vision = case when vision is null or vision = 'A legacy of excellence in education through technology.'
    then 'Building a legacy of excellence in education by harnessing the power of technology.'
    else vision end
where id = 1;
