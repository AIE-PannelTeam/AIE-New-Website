-- AIE: Programs page, 2026-12-18 (user request). Run after 20261218000001_admission.sql.
-- Safe to run twice. What it does:
--   1. Diploma syllabus: every subject (no labs or project work) of the C24 scheme (semesters 1 to 6)
--      and of the C26 scheme (1st year stored as semester 1, then semesters 3 to 6) for CSE, Civil,
--      Mechanical, EEE, ECE and AI, read from the SBTET curriculum PDFs. Fees stay empty ("Fee on request") until the
--      office types them in Table Editor -> subjects.
--   2. Intermediate streams are MPC, CEC and BiPC. MEC is switched off (not deleted, so old
--      enquiries still make sense).
--   3. A new level: Degree, with computer-related courses (BCA, B.Sc CS / Data Science / AI & ML, B.Com Computers).
--   4. Enquiries remember the scheme (C24 / C26) the student picked.
--   5. School (SSC, ICSE, CBSE) and Intermediate (MPC, BiPC, CEC) subjects: the standard board lists.

-- ---------------------------------------------------------------- 1. subjects: scheme, code, kind
alter table public.subjects
  add column if not exists scheme text check (scheme ~ '^[a-z0-9]+$'),         -- 'c24', 'c26'; null = not scheme-based
  add column if not exists code text check (char_length(code) <= 12),          -- 'CS-303'
  add column if not exists kind text not null default 'theory'
    check (kind in ('theory', 'lab', 'elective', 'project'));                  -- theory = added to the ticket by itself, elective = picked

create unique index if not exists subjects_syllabus_uq
  on public.subjects (stream_id, scheme, semester, code) where scheme is not null;

-- the list, once; then the table is made to match it (running this file again after a change is safe)
drop table if exists pg_temp.diploma_syllabus;
create temp table diploma_syllabus (scheme text, branch text, semester smallint, code text, name text, kind text, ord int);
insert into diploma_syllabus values
  ('c24', 'ai', 1, 'HU-101', 'Basic English', 'theory', 1),
  ('c24', 'ai', 1, 'SC-102', 'Basic Engineering Mathematics', 'theory', 2),
  ('c24', 'ai', 1, 'SC-103', 'Basic Physics', 'theory', 3),
  ('c24', 'ai', 1, 'SC-104', 'General Engineering Chemistry', 'theory', 4),
  ('c24', 'ai', 1, 'CS-105', 'Computer Fundamentals & Hardware', 'theory', 5),
  ('c24', 'ai', 1, 'CS-106', 'Basic Electrical & Electronics Engineering', 'theory', 6),
  ('c24', 'ai', 2, 'HU-201', 'Advanced English', 'theory', 7),
  ('c24', 'ai', 2, 'SC-202', 'Engineering Mathematics', 'theory', 8),
  ('c24', 'ai', 2, 'SC-203', 'Applied Physics', 'theory', 9),
  ('c24', 'ai', 2, 'SC-204', 'Applied Engineering Chemistry', 'theory', 10),
  ('c24', 'ai', 2, 'CS-205', 'Programming in C', 'theory', 11),
  ('c24', 'ai', 2, 'CS-206', 'Web Technologies', 'theory', 12),
  ('c24', 'ai', 3, 'SC-301', 'Applied Engineering Mathematics', 'theory', 13),
  ('c24', 'ai', 3, 'EC-302', 'Digital Electronics', 'theory', 14),
  ('c24', 'ai', 3, 'CS-303', 'Data Structures through C', 'theory', 15),
  ('c24', 'ai', 3, 'CS-304', 'OOPs through C++', 'theory', 16),
  ('c24', 'ai', 3, 'CS-305', 'Computer Organization and Architecture', 'theory', 17),
  ('c24', 'ai', 3, 'AI-306', 'Fundamentals of Artificial Intelligence', 'theory', 18),
  ('c24', 'ai', 4, 'SC-401', 'Advanced Engineering Mathematics', 'theory', 19),
  ('c24', 'ai', 4, 'CS-402', 'Java Programming', 'theory', 20),
  ('c24', 'ai', 4, 'CS-403', 'Python Programming', 'theory', 21),
  ('c24', 'ai', 4, 'CS-404', 'Relational Database Management Systems', 'theory', 22),
  ('c24', 'ai', 4, 'AI-405', 'Fundamentals of Data Science', 'theory', 23),
  ('c24', 'ai', 4, 'CS-406', 'Operating Systems', 'theory', 24),
  ('c24', 'ai', 5, 'EC-501', 'Entrepreneurship and Startups', 'theory', 25),
  ('c24', 'ai', 5, 'CS-502', '.NET Programming through C#', 'theory', 26),
  ('c24', 'ai', 5, 'CS-503', 'Mobile Application Development', 'theory', 27),
  ('c24', 'ai', 5, 'AI-504', 'Machine Learning using Python', 'theory', 28),
  ('c24', 'ai', 5, 'CS-505A', 'Internet of Things (IoT)', 'elective', 29),
  ('c24', 'ai', 5, 'CS-505B', 'Cloud Computing and Big Data', 'elective', 30),
  ('c24', 'ai', 5, 'AI-506A', 'Deep Learning', 'elective', 31),
  ('c24', 'ai', 5, 'AI-506B', 'Computer Vision & Image Processing', 'elective', 32),
  ('c24', 'ai', 6, 'AI-601', 'Industrial Training', 'theory', 33),
  ('c24', 'civil', 1, 'HU-101', 'Basic English', 'theory', 34),
  ('c24', 'civil', 1, 'SC-102', 'Basic Engineering Mathematics', 'theory', 35),
  ('c24', 'civil', 1, 'SC-103', 'Basic Physics', 'theory', 36),
  ('c24', 'civil', 1, 'SC-104', 'General Engineering Chemistry', 'theory', 37),
  ('c24', 'civil', 1, 'CE-105', 'Basic Surveying', 'theory', 38),
  ('c24', 'civil', 1, 'CE-106', 'Building Materials', 'theory', 39),
  ('c24', 'civil', 2, 'HU-201', 'Advanced English', 'theory', 40),
  ('c24', 'civil', 2, 'SC-202', 'Engineering Mathematics', 'theory', 41),
  ('c24', 'civil', 2, 'SC-203', 'Applied Physics', 'theory', 42),
  ('c24', 'civil', 2, 'SC-204', 'Applied Engineering Chemistry', 'theory', 43),
  ('c24', 'civil', 2, 'CS-205', 'Programming in C', 'theory', 44),
  ('c24', 'civil', 2, 'CE-206', 'Engineering Mechanics', 'theory', 45),
  ('c24', 'civil', 3, 'SC-301', 'Applied Engineering Mathematics', 'theory', 46),
  ('c24', 'civil', 3, 'CE-302', 'Strength of Materials', 'theory', 47),
  ('c24', 'civil', 3, 'CE-303', 'Hydraulics', 'theory', 48),
  ('c24', 'civil', 3, 'CE-304', 'Levelling Surveying', 'theory', 49),
  ('c24', 'civil', 3, 'CE-305', 'Transportation Engineering', 'theory', 50),
  ('c24', 'civil', 3, 'CE-306', 'Construction Practice', 'theory', 51),
  ('c24', 'civil', 4, 'SC-401', 'Advanced Engineering Mathematics', 'theory', 52),
  ('c24', 'civil', 4, 'CE-402', 'Reinforced Concrete Structures', 'theory', 53),
  ('c24', 'civil', 4, 'CE-403', 'Irrigation Engineering', 'theory', 54),
  ('c24', 'civil', 4, 'CE-404', 'Basic Quantity Surveying', 'theory', 55),
  ('c24', 'civil', 4, 'CE-405', 'Water Supply and Sanitary Engineering', 'theory', 56),
  ('c24', 'civil', 4, 'CE-406', 'Advanced Surveying', 'theory', 57),
  ('c24', 'civil', 5, 'CE-501', 'Construction Management and Entrepreneurship', 'theory', 58),
  ('c24', 'civil', 5, 'CE-502', 'Steel Structures', 'theory', 59),
  ('c24', 'civil', 5, 'CE-503', 'Soil Mechanics', 'theory', 60),
  ('c24', 'civil', 5, 'CE-504', 'Advanced Quantity Surveying', 'theory', 61),
  ('c24', 'civil', 5, 'CE-505A', 'Theory of Structures', 'elective', 62),
  ('c24', 'civil', 5, 'CE-505B', 'Integrated Waste Management', 'elective', 63),
  ('c24', 'civil', 5, 'CE-506A', 'Construction Technology and Valuation', 'elective', 64),
  ('c24', 'civil', 5, 'CE-506B', 'Green Buildings and Energy Conservation', 'elective', 65),
  ('c24', 'civil', 6, 'CE-601', 'Industrial Training', 'theory', 66),
  ('c24', 'cse', 1, 'HU-101', 'Basic English', 'theory', 67),
  ('c24', 'cse', 1, 'SC-102', 'Basic Engineering Mathematics', 'theory', 68),
  ('c24', 'cse', 1, 'SC-103', 'Basic Physics', 'theory', 69),
  ('c24', 'cse', 1, 'SC-104', 'General Engineering Chemistry', 'theory', 70),
  ('c24', 'cse', 1, 'CS-105', 'Computer Fundamentals & Hardware', 'theory', 71),
  ('c24', 'cse', 1, 'CS-106', 'Basic Electrical & Electronics Engineering', 'theory', 72),
  ('c24', 'cse', 2, 'HU-201', 'Advanced English', 'theory', 73),
  ('c24', 'cse', 2, 'SC-202', 'Engineering Mathematics', 'theory', 74),
  ('c24', 'cse', 2, 'SC-203', 'Applied Physics', 'theory', 75),
  ('c24', 'cse', 2, 'SC-204', 'Applied Engineering Chemistry', 'theory', 76),
  ('c24', 'cse', 2, 'CS-205', 'Programming in C', 'theory', 77),
  ('c24', 'cse', 2, 'CS-206', 'Web Technologies', 'theory', 78),
  ('c24', 'cse', 3, 'SC-301', 'Applied Engineering Mathematics', 'theory', 79),
  ('c24', 'cse', 3, 'EC-302', 'Digital Electronics', 'theory', 80),
  ('c24', 'cse', 3, 'CS-303', 'Data Structures through C', 'theory', 81),
  ('c24', 'cse', 3, 'CS-304', 'OOPs through C++', 'theory', 82),
  ('c24', 'cse', 3, 'CS-305', 'Computer Organization and Architecture', 'theory', 83),
  ('c24', 'cse', 3, 'CS-306', 'Computer Networks', 'theory', 84),
  ('c24', 'cse', 4, 'SC-401', 'Advanced Engineering Mathematics', 'theory', 85),
  ('c24', 'cse', 4, 'CS-402', 'Java Programming', 'theory', 86),
  ('c24', 'cse', 4, 'CS-403', 'Python Programming', 'theory', 87),
  ('c24', 'cse', 4, 'CS-404', 'Relational Database Management Systems', 'theory', 88),
  ('c24', 'cse', 4, 'CS-405', 'Cryptography & Network Security', 'theory', 89),
  ('c24', 'cse', 4, 'CS-406', 'Operating Systems', 'theory', 90),
  ('c24', 'cse', 5, 'EC-501', 'Entrepreneurship and Startups', 'theory', 91),
  ('c24', 'cse', 5, 'CS-502', '.NET Programming through C#', 'theory', 92),
  ('c24', 'cse', 5, 'CS-503', 'Mobile Application Development', 'theory', 93),
  ('c24', 'cse', 5, 'CS-504', 'Software Engineering', 'theory', 94),
  ('c24', 'cse', 5, 'CS-505A', 'Internet of Things (IoT)', 'elective', 95),
  ('c24', 'cse', 5, 'CS-505B', 'Cloud Computing and Big Data', 'elective', 96),
  ('c24', 'cse', 5, 'CS-506A', 'Artificial Intelligence', 'elective', 97),
  ('c24', 'cse', 5, 'CS-506B', 'Machine Learning', 'elective', 98),
  ('c24', 'cse', 6, 'CS-601', 'Industrial Training', 'theory', 99),
  ('c24', 'ece', 1, 'HU-101', 'Basic English', 'theory', 100),
  ('c24', 'ece', 1, 'SC-102', 'Basic Engineering Mathematics', 'theory', 101),
  ('c24', 'ece', 1, 'SC-103', 'Basic Physics', 'theory', 102),
  ('c24', 'ece', 1, 'SC-104', 'General Engineering Chemistry', 'theory', 103),
  ('c24', 'ece', 1, 'EC-105', 'Basic Electronics', 'theory', 104),
  ('c24', 'ece', 1, 'EC-106', 'Semiconductor Devices', 'theory', 105),
  ('c24', 'ece', 2, 'HU-201', 'Advanced English', 'theory', 106),
  ('c24', 'ece', 2, 'SC-202', 'Engineering Mathematics', 'theory', 107),
  ('c24', 'ece', 2, 'SC-203', 'Applied Physics', 'theory', 108),
  ('c24', 'ece', 2, 'SC-204', 'Applied Engineering Chemistry', 'theory', 109),
  ('c24', 'ece', 2, 'CS-205', 'Programming in C', 'theory', 110),
  ('c24', 'ece', 2, 'EC-206', 'Electronic Devices and Circuits', 'theory', 111),
  ('c24', 'ece', 3, 'SC-301', 'Applied Engineering Mathematics', 'theory', 112),
  ('c24', 'ece', 3, 'EC-302', 'Digital Electronics', 'theory', 113),
  ('c24', 'ece', 3, 'EC-303', 'Communication Systems', 'theory', 114),
  ('c24', 'ece', 3, 'EC-304', 'Network Analysis', 'theory', 115),
  ('c24', 'ece', 3, 'EC-305', 'Linear Integrated Circuits & Applications', 'theory', 116),
  ('c24', 'ece', 3, 'EC-306', 'Electronic Measuring Instruments', 'theory', 117),
  ('c24', 'ece', 4, 'SC-401', 'Advanced Engineering Mathematics', 'theory', 118),
  ('c24', 'ece', 4, 'EC-402', 'Microprocessors & Microcontrollers', 'theory', 119),
  ('c24', 'ece', 4, 'CS-403', 'Python Programming', 'theory', 120),
  ('c24', 'ece', 4, 'EC-404', 'Data Communications & Computer Networks', 'theory', 121),
  ('c24', 'ece', 4, 'EC-405', 'Microwave Communication', 'theory', 122),
  ('c24', 'ece', 4, 'EC-406', 'Semiconductor Technology', 'theory', 123),
  ('c24', 'ece', 5, 'EC-501', 'Entrepreneurship and Startups', 'theory', 124),
  ('c24', 'ece', 5, 'EC-502', 'Mobile & Optical Fibre Communications', 'theory', 125),
  ('c24', 'ece', 5, 'EC-503', 'Digital Circuit Design using Verilog HDL', 'theory', 126),
  ('c24', 'ece', 5, 'EC-504', 'Industrial & Power Electronics', 'theory', 127),
  ('c24', 'ece', 5, 'CS-505A', 'Internet of Things (IoT)', 'elective', 128),
  ('c24', 'ece', 5, 'EC-505B', 'Signals and Systems', 'elective', 129),
  ('c24', 'ece', 5, 'EC-506A', 'Embedded Systems with Arduino', 'elective', 130),
  ('c24', 'ece', 5, 'CS-506B', 'Machine Learning', 'elective', 131),
  ('c24', 'ece', 6, 'EC-601', 'Industrial Training', 'theory', 132),
  ('c24', 'eee', 1, 'HU-101', 'Basic English', 'theory', 133),
  ('c24', 'eee', 1, 'SC-102', 'Basic Engineering Mathematics', 'theory', 134),
  ('c24', 'eee', 1, 'SC-103', 'Basic Physics', 'theory', 135),
  ('c24', 'eee', 1, 'SC-104', 'General Engineering Chemistry', 'theory', 136),
  ('c24', 'eee', 1, 'EE-105', 'Electrical Engineering Materials', 'theory', 137),
  ('c24', 'eee', 1, 'EE-106', 'Basic Electrical Engineering', 'theory', 138),
  ('c24', 'eee', 2, 'HU-201', 'Advanced English', 'theory', 139),
  ('c24', 'eee', 2, 'SC-202', 'Engineering Mathematics', 'theory', 140),
  ('c24', 'eee', 2, 'SC-203', 'Applied Physics', 'theory', 141),
  ('c24', 'eee', 2, 'SC-204', 'Applied Engineering Chemistry', 'theory', 142),
  ('c24', 'eee', 2, 'CS-205', 'Programming in C', 'theory', 143),
  ('c24', 'eee', 2, 'EE-206', 'Electronic Devices', 'theory', 144),
  ('c24', 'eee', 3, 'SC-301', 'Applied Engineering Mathematics', 'theory', 145),
  ('c24', 'eee', 3, 'EC-302', 'Digital Electronics', 'theory', 146),
  ('c24', 'eee', 3, 'EE-303', 'D.C Machines & Batteries', 'theory', 147),
  ('c24', 'eee', 3, 'EE-304', 'Electrical Circuits', 'theory', 148),
  ('c24', 'eee', 3, 'EE-305', 'Electrical Power Systems (Generation)', 'theory', 149),
  ('c24', 'eee', 3, 'EE-306', 'Electrical and Electronic Measuring Instruments', 'theory', 150),
  ('c24', 'eee', 4, 'SC-401', 'Advanced Engineering Mathematics', 'theory', 151),
  ('c24', 'eee', 4, 'EC-402', 'Microprocessors and Microcontrollers', 'theory', 152),
  ('c24', 'eee', 4, 'EE-403', 'AC Machines', 'theory', 153),
  ('c24', 'eee', 4, 'EE-404', 'Electrical Estimation and Installation', 'theory', 154),
  ('c24', 'eee', 4, 'EE-405', 'Electrical Power Systems (T & D)', 'theory', 155),
  ('c24', 'eee', 4, 'ME-416', 'Basic Mechanical Engineering', 'theory', 156),
  ('c24', 'eee', 5, 'EC-501', 'Entrepreneurship and Startups', 'theory', 157),
  ('c24', 'eee', 5, 'EE-502', 'Power Electronics', 'theory', 158),
  ('c24', 'eee', 5, 'EE-503', 'AC Motors', 'theory', 159),
  ('c24', 'eee', 5, 'EE-504', 'Electrical Utilization and Traction', 'theory', 160),
  ('c24', 'eee', 5, 'EE-505A', 'Industrial Motor Controls', 'elective', 161),
  ('c24', 'eee', 5, 'EE-505B', 'Electric Vehicles', 'elective', 162),
  ('c24', 'eee', 5, 'EE-506A', 'Switchgear and Protection', 'elective', 163),
  ('c24', 'eee', 5, 'EE-506B', 'Advanced Protection of Power Systems', 'elective', 164),
  ('c24', 'eee', 6, 'EE-601', 'Industrial Training', 'theory', 165),
  ('c24', 'mechanical', 1, 'HU-101', 'Basic English', 'theory', 166),
  ('c24', 'mechanical', 1, 'SC-102', 'Basic Engineering Mathematics', 'theory', 167),
  ('c24', 'mechanical', 1, 'SC-103', 'Basic Physics', 'theory', 168),
  ('c24', 'mechanical', 1, 'SC-104', 'General Engineering Chemistry', 'theory', 169),
  ('c24', 'mechanical', 1, 'ME-105', 'Workshop Technology', 'theory', 170),
  ('c24', 'mechanical', 1, 'ME-106', 'Engineering Mechanics', 'theory', 171),
  ('c24', 'mechanical', 2, 'HU-201', 'Advanced English', 'theory', 172),
  ('c24', 'mechanical', 2, 'SC-202', 'Engineering Mathematics', 'theory', 173),
  ('c24', 'mechanical', 2, 'SC-203', 'Applied Physics', 'theory', 174),
  ('c24', 'mechanical', 2, 'SC-204', 'Applied Engineering Chemistry', 'theory', 175),
  ('c24', 'mechanical', 2, 'CS-205', 'Programming in C', 'theory', 176),
  ('c24', 'mechanical', 2, 'ME-206', 'Manufacturing Technology', 'theory', 177),
  ('c24', 'mechanical', 3, 'SC-301', 'Applied Engineering Mathematics', 'theory', 178),
  ('c24', 'mechanical', 3, 'ME-302', 'Strength of Materials', 'theory', 179),
  ('c24', 'mechanical', 3, 'ME-303', 'Thermodynamics', 'theory', 180),
  ('c24', 'mechanical', 3, 'ME-304', 'Fluid Mechanics and Hydraulic Machinery', 'theory', 181),
  ('c24', 'mechanical', 3, 'ME-305', 'Engineering Materials', 'theory', 182),
  ('c24', 'mechanical', 3, 'ME-306', 'Additive and Advanced Manufacturing Process', 'theory', 183),
  ('c24', 'mechanical', 4, 'SC-401', 'Advanced Engineering Mathematics', 'theory', 184),
  ('c24', 'mechanical', 4, 'ME-402', 'Design of Machine Elements', 'theory', 185),
  ('c24', 'mechanical', 4, 'ME-403', 'Thermal Engineering', 'theory', 186),
  ('c24', 'mechanical', 4, 'ME-404', 'Industrial Engineering & Estimation and Costing', 'theory', 187),
  ('c24', 'mechanical', 4, 'ME-405', 'Green Energy Sources', 'theory', 188),
  ('c24', 'mechanical', 4, 'EE-416', 'Basic Electrical & Electronics Engineering', 'theory', 189),
  ('c24', 'mechanical', 5, 'ME-501', 'IME & Startups', 'theory', 190),
  ('c24', 'mechanical', 5, 'ME-502', 'Refrigeration and Air Conditioning', 'theory', 191),
  ('c24', 'mechanical', 5, 'ME-503', 'Computer Aided Design and Manufacturing', 'theory', 192),
  ('c24', 'mechanical', 5, 'ME-504', 'Fluid Power Systems', 'theory', 193),
  ('c24', 'mechanical', 5, 'AU-515A', 'Automobile Engineering', 'elective', 194),
  ('c24', 'mechanical', 5, 'EE-505B', 'Electric Vehicles', 'elective', 195),
  ('c24', 'mechanical', 5, 'CS-506A', 'Artificial Intelligence', 'elective', 196),
  ('c24', 'mechanical', 5, 'ME-506B', 'Mechatronics', 'elective', 197),
  ('c24', 'mechanical', 6, 'ME-601', 'Industrial Training', 'theory', 198),
  ('c26', 'ai', 1, 'HU-101', 'English', 'theory', 199),
  ('c26', 'ai', 1, 'SC-102', 'Engineering Mathematics', 'theory', 200),
  ('c26', 'ai', 1, 'SC-103', 'Engineering Physics', 'theory', 201),
  ('c26', 'ai', 1, 'SC-104', 'Engineering Chemistry', 'theory', 202),
  ('c26', 'ai', 1, 'CS-105', 'Programming in C', 'theory', 203),
  ('c26', 'ai', 1, 'CS-106', 'Computer Fundamentals and Hardware', 'theory', 204),
  ('c26', 'ai', 3, 'CS-301', 'Computer Organization and Architecture', 'theory', 205),
  ('c26', 'ai', 3, 'EC-302', 'Digital Electronics', 'theory', 206),
  ('c26', 'ai', 3, 'CS-303', 'Data Structures through C', 'theory', 207),
  ('c26', 'ai', 3, 'CS-304', 'Python Programming', 'theory', 208),
  ('c26', 'ai', 3, 'CS-305', 'Fundamentals of AI/ML', 'theory', 209),
  ('c26', 'ai', 4, 'CS-401', 'Operating Systems', 'theory', 210),
  ('c26', 'ai', 4, 'CS-402', 'OOPs through Java', 'theory', 211),
  ('c26', 'ai', 4, 'CS-403', 'Relational Database Management Systems', 'theory', 212),
  ('c26', 'ai', 4, 'SC-404', 'Probability and Statistics', 'theory', 213),
  ('c26', 'ai', 4, 'AI-405', 'Machine Learning Algorithms', 'theory', 214),
  ('c26', 'ai', 5, 'ME-501', 'Techno Entrepreneurship & Startups', 'theory', 215),
  ('c26', 'ai', 5, 'AI-502', 'Computer Vision and Image Processing', 'theory', 216),
  ('c26', 'ai', 5, 'AI-503', 'Deep Learning', 'theory', 217),
  ('c26', 'ai', 5, 'AI-504A', 'Data Science', 'elective', 218),
  ('c26', 'ai', 5, 'CS-504B', 'AI Agents', 'elective', 219),
  ('c26', 'ai', 5, 'SC-504C', 'Advanced Engineering Mathematics', 'elective', 220),
  ('c26', 'ai', 5, 'AI-505A', 'Natural Language Processing', 'elective', 221),
  ('c26', 'ai', 5, 'CS-505B', 'Software Engineering', 'elective', 222),
  ('c26', 'ai', 6, 'AI-601', 'Industrial Training', 'theory', 223),
  ('c26', 'civil', 1, 'HU-101', 'English', 'theory', 224),
  ('c26', 'civil', 1, 'SC-102', 'Engineering Mathematics', 'theory', 225),
  ('c26', 'civil', 1, 'CE-103', 'Building Materials and Construction Practice', 'theory', 226),
  ('c26', 'civil', 1, 'CE-104', 'Structural Mechanics', 'theory', 227),
  ('c26', 'civil', 1, 'SC-105', 'Applied Science', 'theory', 228),
  ('c26', 'civil', 1, 'CE-106', 'Surveying', 'theory', 229),
  ('c26', 'civil', 3, 'CE-301', 'Theory of Structures', 'theory', 230),
  ('c26', 'civil', 3, 'CE-302', 'Hydraulics', 'theory', 231),
  ('c26', 'civil', 3, 'CE-303', 'Quantity Surveying', 'theory', 232),
  ('c26', 'civil', 3, 'CE-304', 'Concrete Technology', 'theory', 233),
  ('c26', 'civil', 3, 'CS-305', 'Fundamentals of AI/ML', 'theory', 234),
  ('c26', 'civil', 4, 'CE-401', 'Reinforced Concrete Structures', 'theory', 235),
  ('c26', 'civil', 4, 'CE-402', 'Transportation Engineering', 'theory', 236),
  ('c26', 'civil', 4, 'CE-403', 'Water Supply and Sanitary Engineering', 'theory', 237),
  ('c26', 'civil', 4, 'CE-404', 'Irrigation Engineering', 'theory', 238),
  ('c26', 'civil', 4, 'CE-405', 'Soil Mechanics', 'theory', 239),
  ('c26', 'civil', 5, 'ME-501', 'Techno Entrepreneurship & Startups', 'theory', 240),
  ('c26', 'civil', 5, 'CE-502', 'Steel Structures', 'theory', 241),
  ('c26', 'civil', 5, 'CE-503', 'Prestressing, Precast and PEB Structures', 'theory', 242),
  ('c26', 'civil', 5, 'CE-504A', 'Remote Sensing & GIS', 'elective', 243),
  ('c26', 'civil', 5, 'CE-504B', 'Construction Safety, Formwork and Scaffolding', 'elective', 244),
  ('c26', 'civil', 5, 'SC-504C', 'Advanced Engineering Mathematics', 'elective', 245),
  ('c26', 'civil', 5, 'CE-505A', 'Green Buildings and Sustainability', 'elective', 246),
  ('c26', 'civil', 5, 'CE-505B', 'Retrofitting & Rehabilitation of Buildings', 'elective', 247),
  ('c26', 'civil', 6, 'CE-601', 'Industrial Training', 'theory', 248),
  ('c26', 'cse', 1, 'HU-101', 'English', 'theory', 249),
  ('c26', 'cse', 1, 'SC-102', 'Engineering Mathematics', 'theory', 250),
  ('c26', 'cse', 1, 'SC-103', 'Engineering Physics', 'theory', 251),
  ('c26', 'cse', 1, 'SC-104', 'Engineering Chemistry', 'theory', 252),
  ('c26', 'cse', 1, 'CS-105', 'Programming in C', 'theory', 253),
  ('c26', 'cse', 1, 'CS-106', 'Computer Fundamentals and Hardware', 'theory', 254),
  ('c26', 'cse', 3, 'CS-301', 'Computer Organisation and Architecture', 'theory', 255),
  ('c26', 'cse', 3, 'EC-302', 'Digital Electronics', 'theory', 256),
  ('c26', 'cse', 3, 'CS-303', 'Data Structures through C', 'theory', 257),
  ('c26', 'cse', 3, 'CS-304', 'Python Programming', 'theory', 258),
  ('c26', 'cse', 3, 'CS-305', 'Fundamentals of AI and ML', 'theory', 259),
  ('c26', 'cse', 4, 'CS-401', 'Operating Systems', 'theory', 260),
  ('c26', 'cse', 4, 'CS-402', 'OOPs through Java Programming', 'theory', 261),
  ('c26', 'cse', 4, 'CS-403', 'Relational Database Management Systems', 'theory', 262),
  ('c26', 'cse', 4, 'CS-404', 'Computer Networks and Cyber Security', 'theory', 263),
  ('c26', 'cse', 4, 'CS-405', 'Web Technologies', 'theory', 264),
  ('c26', 'cse', 5, 'ME-501', 'Techno Entrepreneurship & Startups', 'theory', 265),
  ('c26', 'cse', 5, 'CS-502', '.NET Programming through C#', 'theory', 266),
  ('c26', 'cse', 5, 'CS-503', 'Machine Learning', 'theory', 267),
  ('c26', 'cse', 5, 'CS-504A', 'Big Data', 'elective', 268),
  ('c26', 'cse', 5, 'CS-504B', 'AI Agents', 'elective', 269),
  ('c26', 'cse', 5, 'SC-504C', 'Advanced Engineering Mathematics', 'elective', 270),
  ('c26', 'cse', 5, 'CS-505A', 'Cloud Computing', 'elective', 271),
  ('c26', 'cse', 5, 'CS-505B', 'Software Engineering', 'elective', 272),
  ('c26', 'cse', 6, 'CS-601', 'Industrial Training', 'theory', 273),
  ('c26', 'ece', 1, 'HU-101', 'English', 'theory', 274),
  ('c26', 'ece', 1, 'SC-102', 'Engineering Mathematics', 'theory', 275),
  ('c26', 'ece', 1, 'SC-103', 'Engineering Physics', 'theory', 276),
  ('c26', 'ece', 1, 'SC-104', 'Engineering Chemistry', 'theory', 277),
  ('c26', 'ece', 1, 'EC-105', 'Basic Electronics', 'theory', 278),
  ('c26', 'ece', 1, 'EC-106', 'Fundamentals of Computer Programming', 'theory', 279),
  ('c26', 'ece', 3, 'SC-301', 'Advanced Engineering Mathematics', 'theory', 280),
  ('c26', 'ece', 3, 'EC-302', 'Digital Electronics', 'theory', 281),
  ('c26', 'ece', 3, 'EC-303', 'Electronic Devices and Circuits', 'theory', 282),
  ('c26', 'ece', 3, 'EC-304', 'Analog and Digital Communication', 'theory', 283),
  ('c26', 'ece', 3, 'CS-305', 'Fundamentals of AI and ML', 'theory', 284),
  ('c26', 'ece', 4, 'EC-401', 'Microcontrollers', 'theory', 285),
  ('c26', 'ece', 4, 'EC-402', 'Linear Integrated Circuits and Applications', 'theory', 286),
  ('c26', 'ece', 4, 'EC-403', 'Networks and Signals', 'theory', 287),
  ('c26', 'ece', 4, 'EC-404', 'Data Communications and Computer Networks', 'theory', 288),
  ('c26', 'ece', 4, 'EC-405', 'Advanced Communication', 'theory', 289),
  ('c26', 'ece', 5, 'ME-501', 'Techno Entrepreneurship & Startups', 'theory', 290),
  ('c26', 'ece', 5, 'EC-502', '5G Cellular and Optical Fiber Communication', 'theory', 291),
  ('c26', 'ece', 5, 'EC-503', 'Digital Circuit Design using Verilog HDL', 'theory', 292),
  ('c26', 'ece', 5, 'EC-504A', 'Internet of Things', 'elective', 293),
  ('c26', 'ece', 5, 'EC-504B', 'Cyber Security', 'elective', 294),
  ('c26', 'ece', 5, 'EC-505A', 'Semiconductor Technology', 'elective', 295),
  ('c26', 'ece', 5, 'ME-505B', 'Systems Engineering', 'elective', 296),
  ('c26', 'ece', 6, 'EC-601', 'Industrial Training', 'theory', 297),
  ('c26', 'eee', 1, 'HU-101', 'English', 'theory', 298),
  ('c26', 'eee', 1, 'SC-102', 'Engineering Mathematics', 'theory', 299),
  ('c26', 'eee', 1, 'SC-103', 'Engineering Physics', 'theory', 300),
  ('c26', 'eee', 1, 'SC-104', 'Engineering Chemistry', 'theory', 301),
  ('c26', 'eee', 1, 'EE-105', 'Fundamentals of Electrical Engineering', 'theory', 302),
  ('c26', 'eee', 1, 'EE-106', 'Semiconductor Devices and Circuits', 'theory', 303),
  ('c26', 'eee', 3, 'EE-301', 'Electrical & Electronics Measuring Instruments', 'theory', 304),
  ('c26', 'eee', 3, 'EE-302', 'Electrical Circuits', 'theory', 305),
  ('c26', 'eee', 3, 'EE-303', 'DC Machines & Batteries', 'theory', 306),
  ('c26', 'eee', 3, 'EE-304', 'Electrical Power Systems (Generation)', 'theory', 307),
  ('c26', 'eee', 3, 'CS-305', 'Fundamentals of AI/ML', 'theory', 308),
  ('c26', 'eee', 4, 'EE-401', 'Electrical Estimation & Installation', 'theory', 309),
  ('c26', 'eee', 4, 'EE-402', 'Digital Electronics', 'theory', 310),
  ('c26', 'eee', 4, 'EE-403', 'AC Machines-I', 'theory', 311),
  ('c26', 'eee', 4, 'EE-404', 'Power Systems (T&D)', 'theory', 312),
  ('c26', 'eee', 4, 'EE-405', 'Digital Manufacturing in Electrical Engineering', 'theory', 313),
  ('c26', 'eee', 5, 'ME-501', 'Techno Entrepreneurship & Startups', 'theory', 314),
  ('c26', 'eee', 5, 'EE-502', 'Power Electronics', 'theory', 315),
  ('c26', 'eee', 5, 'EE-503', 'AC Machines-II', 'theory', 316),
  ('c26', 'eee', 5, 'EE-504A', 'Switchgear & Protection', 'elective', 317),
  ('c26', 'eee', 5, 'EE-504B', 'Renewable Energy Systems', 'elective', 318),
  ('c26', 'eee', 5, 'SC-504C', 'Advanced Engineering Mathematics', 'elective', 319),
  ('c26', 'eee', 5, 'EE-505A', 'Electric Vehicles & Charging Infrastructure', 'elective', 320),
  ('c26', 'eee', 5, 'EE-505B', 'Electrical Drives and Traction', 'elective', 321),
  ('c26', 'eee', 6, 'EE-601', 'Industrial Training', 'theory', 322),
  ('c26', 'mechanical', 1, 'HU-101', 'English', 'theory', 323),
  ('c26', 'mechanical', 1, 'SC-102', 'Engineering Mathematics', 'theory', 324),
  ('c26', 'mechanical', 1, 'SC-103', 'Engineering Physics', 'theory', 325),
  ('c26', 'mechanical', 1, 'SC-104', 'Engineering Chemistry', 'theory', 326),
  ('c26', 'mechanical', 1, 'CS-115', 'Fundamentals of Python and IoT Programming', 'theory', 327),
  ('c26', 'mechanical', 1, 'ME-106', 'Manufacturing Technology', 'theory', 328),
  ('c26', 'mechanical', 3, 'SC-301', 'Mechanics of Solids', 'theory', 329),
  ('c26', 'mechanical', 3, 'ME-302', 'Thermodynamics', 'theory', 330),
  ('c26', 'mechanical', 3, 'ME-303', 'Additive & Advanced Manufacturing', 'theory', 331),
  ('c26', 'mechanical', 3, 'ME-304', 'Engineering Materials', 'theory', 332),
  ('c26', 'mechanical', 3, 'EE-315', 'Basic Electrical & Electronics Engineering', 'theory', 333),
  ('c26', 'mechanical', 4, 'ME-401', 'Design of Machine Elements', 'theory', 334),
  ('c26', 'mechanical', 4, 'ME-402', 'Thermal Engineering', 'theory', 335),
  ('c26', 'mechanical', 4, 'ME-403', 'Mechatronics', 'theory', 336),
  ('c26', 'mechanical', 4, 'ME-404', 'Product Design & Development and CAM', 'theory', 337),
  ('c26', 'mechanical', 4, 'ME-405', 'Fluid Mechanics & Hydraulic Machinery', 'theory', 338),
  ('c26', 'mechanical', 5, 'ME-501', 'Techno Entrepreneurship & Startups', 'theory', 339),
  ('c26', 'mechanical', 5, 'ME-502', 'Refrigeration & Air-conditioning', 'theory', 340),
  ('c26', 'mechanical', 5, 'ME-503', 'Pneumatics & Electro Pneumatics', 'theory', 341),
  ('c26', 'mechanical', 5, 'ME-504A', 'Industrial Engineering, Estimation & Costing', 'elective', 342),
  ('c26', 'mechanical', 5, 'ME-504B', 'Green Energy Sources', 'elective', 343),
  ('c26', 'mechanical', 5, 'SC-504C', 'Advanced Engineering Mathematics', 'elective', 344),
  ('c26', 'mechanical', 5, 'ME-505A', 'Metrology & Quality Control', 'elective', 345),
  ('c26', 'mechanical', 5, 'ME-505B', 'Systems Engineering', 'elective', 346),
  ('c26', 'mechanical', 6, 'ME-601', 'Industrial Training', 'theory', 347);

insert into public.subjects (stream_id, scheme, semester, code, name, kind, sort_order)
select st.id, v.scheme, v.semester, v.code, v.name, v.kind, v.ord
from diploma_syllabus v
join public.levels l on l.slug = 'diploma'
join public.streams st on st.level_id = l.id and st.slug = v.branch
on conflict (stream_id, scheme, semester, code) where scheme is not null
do update set name = excluded.name, kind = excluded.kind, sort_order = excluded.sort_order, active = true;

-- rows that are no longer in the list (fees typed in by the office stay on the rows that remain)
delete from public.subjects s
using public.streams st, public.levels l
where s.stream_id = st.id and st.level_id = l.id and l.slug = 'diploma' and s.scheme is not null
  and not exists (
    select 1 from diploma_syllabus v
    where v.scheme = s.scheme and v.branch = st.slug and v.semester = s.semester and v.code = s.code
  );

drop table diploma_syllabus;

-- ---------------------------------------------------------------- 2. Intermediate: MPC, CEC, BiPC
insert into public.streams (level_id, slug, name, sort_order)
select l.id, 'bipc', 'BiPC', 3 from public.levels l where l.slug = 'intermediate'
on conflict (level_id, slug) do update set active = true;

update public.streams s set active = false
from public.levels l
where s.level_id = l.id and l.slug = 'intermediate' and s.slug = 'mec';

update public.streams s set sort_order = 2
from public.levels l
where s.level_id = l.id and l.slug = 'intermediate' and s.slug = 'cec';

-- ---------------------------------------------------------------- 3. Degree: computer-related courses only
insert into public.levels (slug, name, sort_order) values ('degree', 'Degree', 5)
on conflict (slug) do update set active = true;

insert into public.streams (level_id, slug, name, sort_order)
select l.id, v.slug, v.name, v.ord
from public.levels l
join (values
  ('bca', 'BCA', 1),
  ('bsc-cs', 'B.Sc Computer Science', 2),
  ('bsc-ds', 'B.Sc Data Science', 3),
  ('bsc-aiml', 'B.Sc AI & ML', 4),
  ('bcom-computers', 'B.Com Computers', 5)
) as v(slug, name, ord) on true
where l.slug = 'degree'
on conflict (level_id, slug) do nothing;

-- ---------------------------------------------------------------- 5. School and Intermediate subjects
-- Standard board subject lists (user request 2026-12-18). Added only where the stream has no
-- subject of that name yet, so running this again changes nothing; edit them in Table Editor -> subjects.
insert into public.subjects (stream_id, name, sort_order)
select st.id, v.name, v.ord
from (values
  ('school', 'ssc', 'First Language (Telugu / Urdu / Hindi)', 1),
  ('school', 'ssc', 'Second Language (Hindi / Telugu)', 2),
  ('school', 'ssc', 'English', 3),
  ('school', 'ssc', 'Mathematics', 4),
  ('school', 'ssc', 'Physical Science', 5),
  ('school', 'ssc', 'Biological Science', 6),
  ('school', 'ssc', 'Social Studies', 7),
  ('school', 'icse', 'English', 1),
  ('school', 'icse', 'Hindi', 2),
  ('school', 'icse', 'Mathematics', 3),
  ('school', 'icse', 'Physics', 4),
  ('school', 'icse', 'Chemistry', 5),
  ('school', 'icse', 'Biology', 6),
  ('school', 'icse', 'History & Civics', 7),
  ('school', 'icse', 'Geography', 8),
  ('school', 'icse', 'Computer Applications', 9),
  ('school', 'cbse', 'English', 1),
  ('school', 'cbse', 'Hindi', 2),
  ('school', 'cbse', 'Mathematics', 3),
  ('school', 'cbse', 'Science', 4),
  ('school', 'cbse', 'Social Science', 5),
  ('intermediate', 'mpc', 'Mathematics (Paper A)', 1),
  ('intermediate', 'mpc', 'Mathematics (Paper B)', 2),
  ('intermediate', 'mpc', 'Physics', 3),
  ('intermediate', 'mpc', 'Chemistry', 4),
  ('intermediate', 'mpc', 'English', 5),
  ('intermediate', 'mpc', 'Second Language', 6),
  ('intermediate', 'bipc', 'Botany', 1),
  ('intermediate', 'bipc', 'Zoology', 2),
  ('intermediate', 'bipc', 'Physics', 3),
  ('intermediate', 'bipc', 'Chemistry', 4),
  ('intermediate', 'bipc', 'English', 5),
  ('intermediate', 'bipc', 'Second Language', 6),
  ('intermediate', 'cec', 'Commerce', 1),
  ('intermediate', 'cec', 'Economics', 2),
  ('intermediate', 'cec', 'Civics', 3),
  ('intermediate', 'cec', 'English', 4),
  ('intermediate', 'cec', 'Second Language', 5)
) as v(level_slug, stream_slug, name, ord)
join public.levels l on l.slug = v.level_slug
join public.streams st on st.level_id = l.id and st.slug = v.stream_slug
where not exists (select 1 from public.subjects x where x.stream_id = st.id and x.name = v.name);

-- ---------------------------------------------------------------- 4. enquiries: scheme
alter table public.enquiries
  add column if not exists scheme text check (scheme ~ '^[a-z0-9]+$');

-- same function as in 20261218000001, plus the scheme
create or replace function public.send_enquiry(p jsonb)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_mobile text := p ->> 'mobile';
  v_name text := btrim(p ->> 'name');
  v_interest text := nullif(btrim(p ->> 'interest'), '');
  v_public_id text;
  v_branch uuid;
begin
  -- two taps at the same moment wait for each other
  perform pg_advisory_xact_lock(hashtextextended('enquiry:' || coalesce(v_mobile, ''), 0));

  select public_id into v_public_id
  from public.enquiries
  where mobile = v_mobile
    and lower(name) = lower(v_name)
    and interest is not distinct from v_interest
    and created_at > now() - interval '24 hours'
  order by created_at desc
  limit 1;
  if v_public_id is not null then
    return jsonb_build_object('publicId', v_public_id, 'duplicate', true);
  end if;

  if (select count(*) from public.enquiries
      where mobile = v_mobile and created_at > now() - interval '24 hours') >= 3 then
    raise exception 'rate_limited' using errcode = 'P0001';
  end if;

  if p ? 'branch_slug' then
    select id into v_branch from public.branches where slug = p ->> 'branch_slug' and active;
  end if;

  v_public_id := 'AIE-' || to_char(now() at time zone 'Asia/Kolkata', 'YYYY') || '-'
    || lpad(nextval('public.enquiry_no_seq')::text, 4, '0');

  insert into public.enquiries (
    public_id, name, mobile, level, stream, scheme, semester, interest, subjects, timing, branch_id,
    ticket_code, channel, source_page, is_minor, guardian_name, guardian_mobile, consent_at, consent_version
  ) values (
    v_public_id,
    v_name,
    v_mobile,
    p ->> 'level',
    p ->> 'stream',
    nullif(p ->> 'scheme', ''),
    nullif(p ->> 'semester', '')::smallint,
    v_interest,
    coalesce(p -> 'subjects', '[]'::jsonb),
    p ->> 'timing',
    v_branch,
    p ->> 'ticket_code',
    coalesce(p ->> 'channel', 'form'),
    p ->> 'source_page',
    coalesce((p ->> 'is_minor')::boolean, false),
    nullif(btrim(p ->> 'guardian_name'), ''),
    nullif(p ->> 'guardian_mobile', ''),
    now(),
    p ->> 'consent_version'
  );

  return jsonb_build_object('publicId', v_public_id, 'duplicate', false);
end;
$$;

revoke all on function public.send_enquiry(jsonb) from public;
grant execute on function public.send_enquiry(jsonb) to anon, authenticated;
