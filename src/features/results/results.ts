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
}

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

/** Podium needs ranks 1, 2 and 3. Returns them in podium order (2, 1, 3) or null. */
export function podium(group: Topper[]): [Topper, Topper, Topper] | null {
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
