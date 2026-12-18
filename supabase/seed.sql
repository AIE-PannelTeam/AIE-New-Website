-- Seed: ONLY verified content (Prompt 00, section 12). Office to confirm before launch.
-- Diploma subjects (C24 / C26) come from migration 20261219000001: on a fresh database run that file again after this seed.
-- Not seeded on purpose: coaching fees, batches/timings, WhatsApp number, Mehdipatnam address, notices.

insert into public.settings (id, phones, whatsapp, email, address, since_year, default_stage)
values (
  1,
  array['+918142625611', '+918142625311'],
  null,
  'info.ahmedsinstitute@gmail.com',
  'Opp. Sahifa Masjid, Beside SBI Bank, Azampura, Chaderghat, Hyderabad, Telangana 500024',
  2015,
  'diploma'
)
on conflict (id) do nothing;

insert into public.branches (slug, name, address, sort_order, active) values
  ('malakpet', 'Malakpet (Chaderghat)', 'Opp. Sahifa Masjid, Beside SBI Bank, Azampura, Chaderghat, Hyderabad, Telangana 500024', 1, true),
  ('mehdipatnam', 'Mehdipatnam', null, 2, false); -- activate once the office sends the address

insert into public.levels (slug, name, sort_order) values
  ('school', 'School', 1),
  ('intermediate', 'Intermediate', 2),
  ('diploma', 'Diploma', 3),
  ('engineering', 'Engineering', 4),
  ('degree', 'Degree', 5);
-- Degree courses: migration 20261219000001.

insert into public.streams (level_id, slug, name, sort_order)
select l.id, s.slug, s.name, s.ord
from public.levels l
join (values
  ('school', 'ssc', 'SSC', 1), ('school', 'icse', 'ICSE', 2), ('school', 'cbse', 'CBSE', 3),
  ('intermediate', 'mpc', 'MPC', 1), ('intermediate', 'cec', 'CEC', 2), ('intermediate', 'bipc', 'BiPC', 3),
  -- Diploma branches as listed in Prompt 02 (office to confirm)
  ('diploma', 'cse', 'CSE', 1), ('diploma', 'civil', 'Civil', 2), ('diploma', 'mechanical', 'Mechanical', 3),
  ('diploma', 'eee', 'EEE', 4), ('diploma', 'ece', 'ECE', 5), ('diploma', 'ai', 'AI', 6),
  ('engineering', 'civil', 'Civil', 1), ('engineering', 'cse', 'CSE', 2), ('engineering', 'mechanical', 'Mechanical', 3),
  ('engineering', 'eee', 'EEE', 4), ('engineering', 'ece', 'ECE', 5), ('engineering', 'ai', 'AI', 6)
) as s(level_slug, slug, name, ord) on s.level_slug = l.slug;

insert into public.exams (code, name) values
  ('tg-eapcet', 'TG EAPCET'),
  ('tg-ecet', 'TG ECET'),
  ('polycet', 'POLYCET');

insert into public.skill_courses (department, name, days, fee, sort_order) values
  ('Computer', 'HTML & CSS', 60, 10000, 1),
  ('Computer', 'Python & Java', 60, 10000, 2),
  ('Computer', 'MySQL & PHP', 60, 10000, 3),
  ('Computer', 'Web Designing', 30, 10000, 4),
  ('Civil', 'AutoCAD BIM', 30, 10000, 5),
  ('Civil', 'E-TABS', 30, 10000, 6),
  ('Civil', 'Quantity Survey', 30, 10000, 7),
  ('Civil', 'Total Station Survey', 30, 10000, 8),
  ('Mechanical', 'AutoCAD 2D/3D', 30, 10000, 9),
  ('Mechanical', 'ANSYS', 30, 10000, 10),
  ('Mechanical', 'HVAC', 30, 10000, 11),
  ('Mechanical', 'MEP', 30, 10000, 12);
