/** About (the institute) and Instructors pages: shared types and pure helpers (server + client). */

export const ABOUT_TITLE = "About Ahmed's Institute of Excellence | Hyderabad";
export const INSTRUCTORS_TITLE = "Our Instructors: Chairman, Managing Director and Faculty | AIE";

/** What a teacher takes, by stream (faculty.subjects). Order = chip order on the Instructors page. */
export const STREAMS = ["school", "intermediate", "diploma", "engineering", "eapcet", "courses"] as const;
export type Stream = (typeof STREAMS)[number];
export const STREAM_META: Record<Stream, { label: string; color: string }> = {
  school: { label: "School", color: "var(--c-line-school)" },
  intermediate: { label: "Intermediate", color: "var(--c-line-inter)" },
  diploma: { label: "Diploma", color: "var(--c-line-diploma)" },
  engineering: { label: "Engineering", color: "var(--c-line-diploma)" },
  eapcet: { label: "EAPCET", color: "var(--c-line-commerce)" },
  courses: { label: "BCA & Courses", color: "var(--c-line-skill)" },
};
export const isStream = (v: string | null): v is Stream => !!v && (STREAMS as readonly string[]).includes(v);

export type StaffType = "teaching" | "office" | "leader";

export const DEPARTMENTS = ["cse", "mechanical", "civil", "ece", "inter"] as const;
export type Department = (typeof DEPARTMENTS)[number];

/** Chip label and the colour bar on the card (programme line colours). */
export const DEPT_META: Record<Department, { label: string; color: string }> = {
  cse: { label: "CSE", color: "var(--c-line-diploma)" },
  mechanical: { label: "Mechanical", color: "var(--c-line-skill)" },
  civil: { label: "Civil", color: "var(--c-line-school)" },
  ece: { label: "ECE", color: "var(--c-line-commerce)" },
  inter: { label: "Inter & School", color: "var(--c-line-inter)" },
};

export interface Teacher {
  id: string;
  /** faculty.slug; null on old rows */
  slug: string | null;
  name: string;
  role: string;
  qualification: string | null;
  department: Department;
  /** only set when the teacher consented to the photo */
  photoUrl: string | null;
  /** 2-3 lines from the teacher; empty = card does not flip */
  topics: string[];
  /** may appear in Person JSON-LD */
  profileConsent: boolean;
  /** what they take, by stream */
  subjects: Partial<Record<Stream, string>>;
  /** teaching = on the wall, office = office team, leader = has a leader section */
  staff: StaffType;
  /** the branch they teach at (branches.name); null = not tied to one branch */
  branch: string | null;
}

/** The Chairman / Managing Director sections (table leaders). */
export interface Leader {
  name: string;
  role: string;
  qualification: string | null;
  /** paragraphs */
  bio: string[];
  /** null = the built-in photo for that name, else initials */
  photoUrl: string | null;
  photoAlt: string;
}

export interface AboutData {
  teachers: Teacher[];
  /** photo with students, shown under the hero; null = not shown */
  photoUrl: string | null;
  /** null = the leaders table does not exist yet: the built-in Chairman + Managing Director */
  leaders: Leader[] | null;
  mission: string;
  vision: string;
  highlights: string[];
  /** About page texts (from ahmedsinstitute.in; office-editable in settings) */
  aboutTagline: string;
  aboutIntro: string[];
  /** one line under each highlight, same order */
  highlightNotes: string[];
  careerText: string;
}

/** A teacher who is also a leader is shown once, in the leader's section. */
export const sameName = (a: string, b: string) => a.trim().toLowerCase().replace(/\s+/g, " ") === b.trim().toLowerCase().replace(/\s+/g, " ");

/**
 * The title was "Chairman & Managing Director" in Prompt 06; on 2026-12-15 the user said the Managing
 * Director is Mr. Mohammed Rasool. Degree in brackets kept exactly as given until the office confirms it.
 */
export const CHAIRMAN = { name: "Er. Salman Ahmed", role: "Chairman", qualification: "DCE, B.E, M.E, (PhD)" } as const;

/** Both texts are AIE's own, from instructor.html on ahmedsinstitute.in (user request 2026-12-15); only small language fixes. */
export const CHAIRMAN_BIO = [
  "Er. Salman Ahmed is a well-known name in the field of education in Telangana. He did his Diploma at the Government Polytechnic and went on to complete his Graduation and Masters at Osmania University.",
  "His journey in the teaching profession began in 2015, when he established Ahmed\u2019s Institute of Excellence in Hyderabad. In a short period, the institute has become a well-known name in the city. He has motivated and guided thousands of graduates for various competitive exams and has been instrumental in producing top rankers.",
  "He is known for his inspiring and motivating lectures, and has helped many students achieve their dream of a successful career.",
];
export const MD_BIO = [
  "Mr. Mohammed Rasool is the Managing Director of Ahmed\u2019s Institute of Excellence. He is dedicated to guiding students toward academic success through quality education, practical learning and career-focused training.",
  "With a strong background in Computer Science and Engineering, he focuses on creating a positive learning environment where students can improve their technical skills, confidence and future opportunities.",
  "His vision is to provide modern, industry-oriented education that helps students achieve excellence in academics and in their professional careers.",
];

/** The faculty row with this role has its own section, not a card on the teachers' wall. */
export const isManagingDirector = (t: Teacher) => /^managing director$/i.test(t.role.trim());

/**
 * Fallbacks, the institute's own words from ahmedsinstitute.in (About us, Vision, Mission, the four
 * highlights). The office edits them in settings (migration 20261222000001).
 */
export const MISSION =
  "To provide accessible and high-quality coaching and practical courses that equip students with the skills, knowledge and confidence to excel in entrance exams, engineering subjects and practical fields, fostering a generation of skilled professionals for the nation\u2019s progress.";
export const VISION = "Building a legacy of excellence in education by harnessing the power of technology.";
export const ABOUT_TAGLINE = "We are a platform where students not just learn but build their career.";
export const ABOUT_INTRO = [
  "We at AIE take great pride in welcoming you to one of the best engineering institutes in the Hyderabad region. Since 2015, AIE has guided the careers and lives of many successful engineering aspirants. We follow unique strategies in our teaching so that every student enjoys learning and gains syllabus-level knowledge as well as lifelong learning.",
  "We focus on making the gap between students and the syllabus smaller, to give students the confidence to cross it and achieve academic success. We keep following and improving the most straightforward techniques that let students learn more in less time and remember it for longer. We treat students well and are always ready to help them with their careers and learning.",
];
export const HIGHLIGHT_NOTES = [
  "A learning experience that gives students the knowledge, skills and competencies they need to succeed in their lives.",
  "Instructors who inspire and motivate students while giving them the knowledge and skills they need to succeed.",
  "We track every student\u2019s progress with weekly tests and quizzes.",
  "Certification courses that show what a student knows and add credibility to their resume.",
];
export const CAREER_TEXT =
  "AIE is proud to train students and help them achieve their dreams. Our team\u2019s leadership and good decisions have always helped students succeed in their careers and lives.";

export const HIGHLIGHTS = ["Top-quality education", "Skilled instructors", "Weekly tests and quizzes", "Certification courses"];

/** Cards shown before "Show all". */
export const FIRST_PAGE = 12;

/** Chips: "All" + departments that actually have a teacher, in fixed order. */
/** Chips: streams some teacher on the wall takes, in fixed order. */
export function streamsOf(teachers: Teacher[]): Stream[] {
  return STREAMS.filter((s) => teachers.some((t) => t.subjects[s]));
}

export function filterByStream(teachers: Teacher[], stream: Stream | "all"): Teacher[] {
  return stream === "all" ? teachers : teachers.filter((t) => t.subjects[stream]);
}

/** Branch chips: the branches teachers on the wall teach at, first-seen order (the list is sorted by branch). */
export function branchesOf(teachers: Teacher[]): string[] {
  return [...new Set(teachers.map((t) => t.branch).filter((b): b is string => !!b))];
}

export function filterByBranch(teachers: Teacher[], branch: string | "all"): Teacher[] {
  return branch === "all" ? teachers : teachers.filter((t) => t.branch === branch);
}

export function departmentsOf(teachers: Teacher[]): Department[] {
  const present = new Set(teachers.map((t) => t.department));
  return DEPARTMENTS.filter((d) => present.has(d));
}

export function filterTeachers(teachers: Teacher[], dept: Department | "all"): Teacher[] {
  return dept === "all" ? teachers : teachers.filter((t) => t.department === dept);
}

/** "Mr. Mohammed Rasool" -> "MR" (titles skipped). */
export function initials(name: string): string {
  const words = name
    .replace(/^(mr|mrs|ms|dr|er|prof)\.?\s+/i, "")
    .split(/\s+/)
    .filter(Boolean);
  const first = words[0]?.[0] ?? "";
  const last = words.length > 1 ? words[words.length - 1]![0] : "";
  return (first + last).toUpperCase();
}

export const isDepartment = (v: string | null): v is Department => !!v && (DEPARTMENTS as readonly string[]).includes(v);

export const showingText = (n: number) => `Showing ${n} ${n === 1 ? "teacher" : "teachers"}`;
