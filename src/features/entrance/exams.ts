/**
 * Entrance Exams page (Prompt 03): shared types, the exam list and the
 * countdown maths. No server-only imports: used by client components too.
 */

export const EXAM_SLUGS = ["eapcet", "ecet", "polycet"] as const;
export type ExamSlug = (typeof EXAM_SLUGS)[number];

export const isExamSlug = (v: unknown): v is ExamSlug => typeof v === "string" && (EXAM_SLUGS as readonly string[]).includes(v);

/**
 * `code` matches public.exams.code. `subjects` is the fixed chip list from the
 * prompt (EAPCET only); ECET / POLYCET subjects come from the chapters table.
 */
export const EXAM_META: Record<ExamSlug, { code: string; name: string; subjects: string[] }> = {
  eapcet: { code: "tg-eapcet", name: "TG EAPCET", subjects: ["Maths", "Physics", "Chemistry"] },
  ecet: { code: "tg-ecet", name: "TG ECET", subjects: [] },
  polycet: { code: "polycet", name: "POLYCET", subjects: [] },
};

export const examPath = (slug: ExamSlug) => `/entrance/${slug}`;

export const HUB_TITLE = "TG EAPCET, ECET and POLYCET Coaching in Hyderabad | AIE";
export const examTitle = (slug: ExamSlug) => `${EXAM_META[slug].name} Coaching in Hyderabad | AIE`;

export type Priority = 1 | 2 | 3;

/** Text fields are already-safe HTML: plain text escaped, $maths$ typeset by KaTeX on the server. */
export interface DppQuestion {
  id: number;
  subject: string;
  topic: string;
  questionHtml: string;
  optionsHtml: string[];
  correctIndex: number;
  hintHtml: string | null;
  solutionHtml: string;
}

export interface Chapter {
  id: string;
  subject: string;
  name: string;
  priority: Priority | null;
  subtopics: string[];
  notesUrl: string | null;
  practiceUrl: string | null;
}

export interface EntranceExam {
  slug: ExamSlug;
  code: string;
  name: string;
  /** "YYYY-MM-DD" (IST calendar day) or null = to be announced */
  date: string | null;
  /** full-course fee in rupees, or null = "Fee on request" */
  fee: number | null;
  question: DppQuestion | null;
  subjects: string[];
  chapters: Chapter[];
}

export interface EntranceData {
  exams: EntranceExam[];
  /** "Malakpet (Chaderghat) · 6:00 pm to 8:00 pm" from active entrance batches; null = none listed yet */
  batchLine: string | null;
  /** server time when this data was read: first countdown frame, so HTML and hydration match */
  renderedAt: number;
}

/* ---------------------------------------------------------------- countdown */

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** 00:00 IST on the exam day, as epoch ms. null if the date is missing or malformed. */
export function examStartMs(iso: string | null): number | null {
  const m = iso ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso) : null;
  if (!m) return null;
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) - IST_OFFSET_MS;
}

export const examYear = (iso: string | null): string | null => (iso && /^\d{4}/.test(iso) ? iso.slice(0, 4) : null);

export type Countdown =
  | { kind: "tba" }
  | { kind: "future"; days: number; hours: number; minutes: number; seconds: number }
  | { kind: "today" }
  | { kind: "past" };

/**
 * Time left until the exam day starts (Asia/Kolkata), whatever the visitor's
 * own timezone. On the exam day itself: "today"; from the next IST midnight: "past".
 */
export function getCountdown(iso: string | null, nowMs: number): Countdown {
  const start = examStartMs(iso);
  if (start === null) return { kind: "tba" };
  if (nowMs >= start + DAY_MS) return { kind: "past" };
  if (nowMs >= start) return { kind: "today" };
  const total = Math.floor((start - nowMs) / 1000);
  return {
    kind: "future",
    days: Math.floor(total / 86_400),
    hours: Math.floor((total % 86_400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  };
}

export const pad2 = (n: number) => String(n).padStart(2, "0");

/* ---------------------------------------------------------------- heat map */

/** Highest priority first, then the office's order. Unset priorities sort last. */
export function sortChapters(list: Chapter[]): Chapter[] {
  return [...list].sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0));
}

export const PRIORITY_BADGE: Record<Priority, string> = { 3: "FIRST", 2: "NEXT", 1: "LATER" };
export const PRIORITY_WORDS: Record<Priority, string> = { 3: "study first", 2: "study next", 1: "study later" };

/** The chips for one exam: fixed list (EAPCET) plus any subject that has chapters, in first-seen order. */
export function subjectsFor(base: string[], chapters: Chapter[]): string[] {
  const out = [...base];
  for (const c of chapters) if (!out.includes(c.subject)) out.push(c.subject);
  return out;
}
