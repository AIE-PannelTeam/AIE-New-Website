/**
 * Programs page (Prompt 02) shared types and fixed lists.
 * Plain data, safe on both server and client.
 */
import type { RouteLine } from "@/components/line-map/data";
import { BOARD_SUBJECTS } from "./boardSubjects";
import { DIPLOMA_SYLLABUS, type SubjectKind } from "./diplomaSyllabus";

export type { SubjectKind };

export const LEVELS = ["school", "intermediate", "diploma", "engineering", "degree", "skill"] as const;
export type LevelSlug = (typeof LEVELS)[number];

export interface LevelTab {
  slug: LevelSlug;
  /** tab and ticket text */
  label: string;
  /** what the stream step asks for */
  step1: "Board" | "Stream" | "Branch" | "Course" | "Department";
  /** semesters to offer (0 = no semester step); Diploma takes its semesters from the scheme */
  semesters: number;
  /** Diploma: the student first picks the scheme (C24 / C26) */
  schemes?: boolean;
}

export const LEVEL_TABS: LevelTab[] = [
  { slug: "school", label: "School", step1: "Board", semesters: 0 },
  { slug: "intermediate", label: "Intermediate", step1: "Stream", semesters: 0 },
  { slug: "diploma", label: "Diploma", step1: "Branch", semesters: 0, schemes: true },
  { slug: "engineering", label: "B.E / B.Tech", step1: "Branch", semesters: 8 },
  { slug: "degree", label: "Degree", step1: "Course", semesters: 6 },
  { slug: "skill", label: "Job Skills", step1: "Department", semesters: 0 },
];

/**
 * Diploma schemes (SBTET Telangana). `semesters` = what the student can pick;
 * C26 is year-wise for now: its 1st year is stored as semester 1.
 * Office-editable: table diploma_schemes; this list is the fallback.
 */
export interface Scheme {
  slug: string;
  label: string;
  note: string;
  semesters: Array<{ value: number; label: string }>;
}

export const DIPLOMA_SCHEMES: Scheme[] = [
  {
    slug: "c24",
    label: "C24",
    note: "Semesters 1 to 6",
    semesters: [1, 2, 3, 4, 5, 6].map((n) => ({ value: n, label: `Semester ${n}` })),
  },
  {
    slug: "c26",
    label: "C26",
    note: "New scheme · 1st Year, then Semesters 3 to 6",
    semesters: [{ value: 1, label: "1st Year" }, ...[3, 4, 5, 6].map((n) => ({ value: n, label: `Semester ${n}` }))],
  },
];

export const schemeBySlug = (catalog: Pick<Catalog, "schemes">, slug: string | null) => catalog.schemes.find((x) => x.slug === slug) ?? null;

/** "Semester 3", or the scheme's own label ("1st Year" for C26) */
export function semesterLabel(scheme: Scheme | null, semester: number): string {
  return scheme?.semesters.find((x) => x.value === semester)?.label ?? `Semester ${semester}`;
}

export const levelTab = (slug: LevelSlug): LevelTab => LEVEL_TABS.find((l) => l.slug === slug)!;

export function isLevel(v: unknown): v is LevelSlug {
  return typeof v === "string" && (LEVELS as readonly string[]).includes(v);
}

/** Line colour of the page and ticket, the same as on the Home map. */
export function programLine(level: LevelSlug, stream: string): RouteLine {
  if (level === "school") return "school";
  if (level === "skill") return "skill";
  if (level === "intermediate") return stream === "cec" ? "commerce" : "inter";
  return "diploma";
}

export type FeeUnit = "per_subject" | "per_month" | "full_course";
export const FEE_UNITS: FeeUnit[] = ["per_subject", "per_month", "full_course"];

export interface CatalogStream {
  slug: string;
  name: string;
}

export interface CatalogSubject {
  id: number;
  level: LevelSlug;
  stream: string;
  /** null = shown for every semester */
  semester: number | null;
  /** Diploma: "c24" / "c26"; null = not scheme-based */
  scheme: string | null;
  /** "CS-303" */
  code: string | null;
  /** theory subjects go on the ticket by themselves when the semester is picked */
  kind: SubjectKind;
  name: string;
  batchDays: number | null;
  /** null = "Fee on request" */
  fee: number | null;
  unit: FeeUnit;
}

export interface CatalogBranch {
  slug: string;
  name: string;
}

export type BatchType = "night" | "day_forwarding" | "job_skill" | "entrance";

export interface CatalogBatch {
  type: BatchType;
  branch: string;
  /** null = every level / every stream */
  level: LevelSlug | null;
  stream: string | null;
}

export interface Catalog {
  streams: Record<LevelSlug, CatalogStream[]>;
  /** Diploma schemes (C24, C26) */
  schemes: Scheme[];
  /** which timings each level offers (one = taken by itself, not asked) */
  levelTimings: Record<LevelSlug, TimingKey[]>;
  subjects: CatalogSubject[];
  branches: CatalogBranch[];
  batches: CatalogBatch[];
}

/**
 * Timing cards. `url` is the short form used in ?t=. The job-skill batch
 * belongs to the Job Skills tab only.
 */
export const TIMINGS = [
  { url: "night", type: "night", label: "Tuition", note: "after college hours", clock: [8, 0] },
  { url: "day", type: "day_forwarding", label: "Day college", note: "full-day classes and support", clock: [9, 0] },
  { url: "job", type: "job_skill", label: "Job-skill batch", note: "30 to 60 days", clock: [5, 0] },
] as const satisfies ReadonlyArray<{ url: string; type: BatchType; label: string; note: string; clock: readonly [number, number] }>;

export type TimingKey = (typeof TIMINGS)[number]["url"];

export const timingByKey = (k: TimingKey) => TIMINGS.find((t) => t.url === k)!;

export function isTiming(v: unknown): v is TimingKey {
  return typeof v === "string" && TIMINGS.some((t) => t.url === v);
}

/**
 * What each level offers (user, 2026-12-18): School, Intermediate, Diploma and
 * B.E have tuition; Degree has day college and tuition. With one option the
 * timing step is not shown and the ticket takes it by itself.
 * Office-editable: levels.timings; this is the fallback.
 */
export const LEVEL_TIMINGS: Record<LevelSlug, TimingKey[]> = {
  school: ["night"],
  intermediate: ["night"],
  diploma: ["night"],
  engineering: ["night"],
  degree: ["day", "night"],
  skill: ["job"],
};

/** The built-in Diploma syllabus as catalog subjects (ids 10001+, used until the migration has run). */
export const BUILT_IN_DIPLOMA_SUBJECTS: CatalogSubject[] = DIPLOMA_SYLLABUS.map(([scheme, stream, semester, code, name, kind], i) => ({
  id: 10001 + i,
  level: "diploma",
  stream,
  semester,
  scheme,
  code,
  kind,
  name,
  batchDays: null,
  fee: null,
  unit: "per_subject",
}));

/** The built-in School and Intermediate subjects (ids 30001+, used while the database has none for that level). */
export const BUILT_IN_BOARD_SUBJECTS: CatalogSubject[] = BOARD_SUBJECTS.flatMap(([level, stream, names]) =>
  names.map((name) => ({ level, stream, name })),
).map(({ level, stream, name }, i) => ({
  id: 30001 + i,
  level,
  stream,
  semester: null,
  scheme: null,
  code: null,
  kind: "theory" as const,
  name,
  batchDays: null,
  fee: null,
  unit: "per_subject" as const,
}));

/**
 * Verified fallback (Prompt 00 section 12, Prompt 02 step 1 lists, user changes of
 * 2026-12-18, the SBTET Diploma syllabus): used when the database is not configured.
 * No fees or batches are invented.
 */
const BRANCHES_6: CatalogStream[] = [
  { slug: "cse", name: "CSE" },
  { slug: "civil", name: "Civil" },
  { slug: "mechanical", name: "Mechanical" },
  { slug: "eee", name: "EEE" },
  { slug: "ece", name: "ECE" },
  { slug: "ai", name: "AI" },
];

export const FALLBACK_CATALOG: Catalog = {
  streams: {
    school: [
      { slug: "ssc", name: "SSC" },
      { slug: "icse", name: "ICSE" },
      { slug: "cbse", name: "CBSE" },
    ],
    intermediate: [
      { slug: "mpc", name: "MPC" },
      { slug: "cec", name: "CEC" },
      { slug: "bipc", name: "BiPC" },
    ],
    diploma: BRANCHES_6,
    engineering: BRANCHES_6,
    // Degree: computer-related courses only (user, 2026-12-18); 6 semesters, subjects typed by the student
    degree: [
      { slug: "bca", name: "BCA" },
      { slug: "bsc-cs", name: "B.Sc Computer Science" },
      { slug: "bsc-ds", name: "B.Sc Data Science" },
      { slug: "bsc-aiml", name: "B.Sc AI & ML" },
      { slug: "bcom-computers", name: "B.Com Computers" },
    ],
    // Job Skills: the Skills page departments; the courses come from skill_courses (withSkillCourses)
    skill: [
      { slug: "cse", name: "Computer Science" },
      { slug: "civil", name: "Civil" },
      { slug: "mechanical", name: "Mechanical" },
    ],
  },
  schemes: DIPLOMA_SCHEMES,
  levelTimings: LEVEL_TIMINGS,
  subjects: [...BUILT_IN_DIPLOMA_SUBJECTS, ...BUILT_IN_BOARD_SUBJECTS],
  branches: [{ slug: "malakpet", name: "Malakpet (Chaderghat)" }],
  batches: [],
};

/** skill_courses.department -> Job Skills stream */
const SKILL_STREAM: Record<string, string> = { Computer: "cse", Civil: "civil", Mechanical: "mechanical" };

/**
 * Adds the Skills page courses to the catalog as Job Skills subjects (ids 20001+,
 * in the Skills page order; full-course fee and days as on that page).
 */
export function withSkillCourses(
  catalog: Catalog,
  courses: Array<{ name: string; department: string; days: number | null; fee: number | null }>,
): Catalog {
  const subjects: CatalogSubject[] = courses.flatMap((c, i) => {
    const stream = SKILL_STREAM[c.department];
    return stream
      ? [{ id: 20001 + i, level: "skill" as const, stream, semester: null, scheme: null, code: null, kind: "theory" as const, name: c.name, batchDays: c.days, fee: c.fee, unit: "full_course" as const }]
      : [];
  });
  return { ...catalog, subjects: [...catalog.subjects.filter((s) => s.level !== "skill"), ...subjects] };
}
