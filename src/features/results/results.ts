/** Results & Notices (Prompt 07): shared types and pure helpers (server + client). */
import { z } from "zod";

export const RESULTS_TITLE = "AIE Exam Results and Toppers | Ahmed's Institute";

/** "out" = students can see their marks; "awaited" = held, marks not published yet. */
export type ExamStatus = "awaited" | "out";

/** An exam held at AIE. Public: never carries anyone's marks. */
export interface AieExam {
  code: string;
  name: string;
  /** class or batch, e.g. "Inter MPC 1st year" */
  audience: string | null;
  /** yyyy-mm-dd */
  heldOn: string;
  status: ExamStatus;
}

export interface Topper {
  id: string;
  name: string;
  exam: string;
  year: number;
  marks: string;
  rank: number;
  photoUrl: string | null;
  /** toppers.course; null on rows from before the filter (not shown) */
  course: TopperCourse | null;
  /** stream slug of the course's branch list (cse, civil, mpc ...); null = whole course */
  branch: string | null;
}

/** The toppers filter (user request 2026-12-19). Branches come from the Programs streams of `from`. */
export const TOPPER_COURSES = ["diploma", "intermediate", "ecet", "eapcet"] as const;
export type TopperCourse = (typeof TOPPER_COURSES)[number];
export const isTopperCourse = (v: unknown): v is TopperCourse => typeof v === "string" && (TOPPER_COURSES as readonly string[]).includes(v);

export const TOPPER_COURSE_META: Record<TopperCourse, { label: string; from: "diploma" | "intermediate"; only?: string[] }> = {
  diploma: { label: "Diploma", from: "diploma" },
  intermediate: { label: "Intermediate", from: "intermediate" },
  // ECET is written by Diploma students: the Diploma branches
  ecet: { label: "ECET", from: "diploma" },
  // EAPCET: Engineering (MPC) and Agriculture & Pharmacy (BiPC)
  eapcet: { label: "EAPCET", from: "intermediate", only: ["mpc", "bipc"] },
};

export interface TopperBranch {
  slug: string;
  name: string;
}
export type TopperBranches = Record<TopperCourse, TopperBranch[]>;

/**
 * Branch list per course from the site's own streams (Programs), in their
 * order. A branch used by a topper but missing from the list is added at the
 * end, so no published topper is ever unreachable.
 */
export function topperBranches(streams: Record<"diploma" | "intermediate", TopperBranch[]>, toppers: Topper[]): TopperBranches {
  const out = {} as TopperBranches;
  for (const c of TOPPER_COURSES) {
    const meta = TOPPER_COURSE_META[c];
    const list = streams[meta.from].filter((s) => !meta.only || meta.only.includes(s.slug)).map((s) => ({ slug: s.slug, name: s.name }));
    for (const t of toppers) {
      if (t.course === c && t.branch && !list.some((s) => s.slug === t.branch)) list.push({ slug: t.branch, name: t.branch.toUpperCase() });
    }
    out[c] = list;
  }
  return out;
}

/** Toppers of one course, and of one branch unless "all". */
export const filterToppers = (t: Topper[], course: TopperCourse, branch: string) =>
  t.filter((x) => x.course === course && (branch === "all" || x.branch === branch));

export interface Review {
  id: string;
  author: string;
  text: string;
  rating: number;
}

export interface ResultsData {
  /** newest first */
  exams: AieExam[];
  /** ISO time of the last exam change; null when unknown */
  examsUpdatedAt: string | null;
  toppers: Topper[];
  reviews: Review[];
}

export const STATUS_LABEL: Record<ExamStatus, string> = { out: "RESULT OUT", awaited: "AWAITED" };

/** "12 Dec 2026, 4:05 pm" in India time. */
export function formatIst(iso: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(new Date(iso));
}

/** Codes of exams that are new or changed status between two reads. */
export function changedExams(before: AieExam[], after: AieExam[]): string[] {
  const old = new Map(before.map((e) => [e.code, e.status]));
  return after.filter((e) => old.get(e.code) !== e.status).map((e) => e.code);
}

/* ---------------------------------------------------------------- toppers */

export const examsOf = (t: Topper[]) => [...new Set(t.map((x) => x.exam))].sort();
export const yearsOf = (t: Topper[]) => [...new Set(t.map((x) => x.year))].sort((a, b) => b - a);

/** Toppers for one year + exam, best rank first. */
export function topperGroup(t: Topper[], year: number, exam: string): Topper[] {
  return t.filter((x) => x.year === year && x.exam === exam).sort((a, b) => a.rank - b.rank);
}

/**
 * Podium needs exactly one rank 1, 2 and 3. Returns them in podium order (2, 1, 3) or null
 * (e.g. "All branches" with a rank 1 in two branches: simple cards instead).
 */
export function podium(group: Topper[]): [Topper, Topper, Topper] | null {
  const ranks = group.map((x) => x.rank).filter((r) => r <= 3);
  if (new Set(ranks).size !== ranks.length) return null;
  const by = (r: number) => group.find((x) => x.rank === r);
  const [first, second, third] = [by(1), by(2), by(3)];
  return first && second && third ? [second, first, third] : null;
}

/* ---------------------------------------------------------------- my result lookup */

/** Step 1 (ID) + step 2 (date of birth + last 4 digits of the registered mobile). */
export const lookupSchema = z.object({
  id: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9/-]{3,30}$/, "Enter your AIE student ID or hall ticket number."),
  dob: z.iso.date({ error: "Enter your date of birth." }),
  last4: z.string().regex(/^\d{4}$/, "Enter the last 4 digits."),
  /** honeypot */
  company: z.string().max(0).optional().default(""),
});
export type LookupInput = z.input<typeof lookupSchema>;

export interface ScoreRow {
  date: string;
  /** exam name, e.g. "Unit Test 1"; null for a score not linked to an exam */
  exam: string | null;
  subject: string;
  marks: number;
  max: number;
  rank: number | null;
}

export type LookupResponse =
  | { status: "ok"; name: string; batch: string | null; scores: ScoreRow[] }
  | { status: "failed" | "locked" | "unavailable" | "invalid"; message: string };

/** Same message whether the ID is unknown or the details are wrong (IDs can't be guessed). */
export const LOOKUP_MESSAGES = {
  failed: "We couldn't verify these details. Check them and try again, or ask the office.",
  locked: "Too many tries. Please wait 15 minutes and try again, or ask the office.",
  unavailable: "Scores can't be shown right now. Please try again later, or ask the office.",
  invalid: "Please check the details.",
} as const;

/** "42.5" / "42" for marks. */
export const fmtMarks = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1).replace(/\.0$/, ""));

/** "12 Dec 2026" from yyyy-mm-dd. */
export function fmtDate(d: string): string {
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`));
}
