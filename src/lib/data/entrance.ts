import "server-only";
import { cache } from "react";
import {
  EXAM_META,
  EXAM_SLUGS,
  subjectsFor,
  type Chapter,
  type DppQuestion,
  type EntranceData,
  type ExamSlug,
  type Priority,
} from "@/features/entrance/exams";
import { renderMathText } from "@/lib/math/render";
import { createPublicClient } from "@/lib/supabase/public";
import { isTestCatalog, TEST_ENTRANCE } from "./test-catalog";

/** Cache tag the admin panel revalidates when exams, questions or chapters change. */
export const ENTRANCE_TAG = "entrance";

/** Raw question as stored (maths in $...$). */
export interface RawQuestion {
  id: number;
  subject: string;
  topic: string;
  question: string;
  options: string[];
  correct_index: number;
  hint: string | null;
  solution: string;
}

/**
 * Only what Prompt 03 itself provides, used when the database is not set up:
 * the |adj A| sample (answer 4) and the ten Maths chapter names, no priority.
 * Mirrors the seed in supabase/migrations/20261212000001_entrance.sql.
 */
const SAMPLE_QUESTION: RawQuestion = {
  id: 1,
  subject: "Maths",
  topic: "Matrices",
  question: "A is a $3 \\times 3$ matrix with $|A| = 2$. Then $|\\operatorname{adj} A| = ?$",
  options: ["$2$", "$4$", "$8$", "$16$"],
  correct_index: 1,
  hint: "For an $n \\times n$ matrix, $|\\operatorname{adj} A| = |A|^{n-1}$.",
  solution: "$n = 3$, so $|\\operatorname{adj} A| = 2^2 = 4$.",
};

const SAMPLE_CHAPTERS = [
  "Integration",
  "Vectors",
  "Probability",
  "Matrices",
  "Limits",
  "Differential Equations",
  "Complex Numbers",
  "Circles",
  "Trigonometry",
  "Parabola",
];

export const FALLBACK_RAW: RawEntrance = {
  exams: EXAM_SLUGS.map((slug) => ({ slug, name: EXAM_META[slug].name, date: null, fee: null })),
  questions: { eapcet: SAMPLE_QUESTION },
  chapters: {
    eapcet: SAMPLE_CHAPTERS.map((name, i) => ({
      id: `sample-${i + 1}`,
      subject: "Maths",
      name,
      priority: null,
      subtopics: [],
      notesUrl: null,
      practiceUrl: null,
    })),
  },
  batchLine: null,
};

export interface RawEntrance {
  exams: Array<{ slug: ExamSlug; name: string; date: string | null; fee: number | null }>;
  questions: Partial<Record<ExamSlug, RawQuestion>>;
  chapters: Partial<Record<ExamSlug, Chapter[]>>;
  batchLine: string | null;
}

const renderQuestion = (q: RawQuestion): DppQuestion => ({
  id: q.id,
  subject: q.subject,
  topic: q.topic,
  questionHtml: renderMathText(q.question),
  optionsHtml: q.options.map(renderMathText),
  correctIndex: q.correct_index,
  hintHtml: q.hint ? renderMathText(q.hint) : null,
  solutionHtml: renderMathText(q.solution),
});

/** Raw rows -> what the page renders (maths typeset, subjects worked out). */
export function buildEntrance(raw: RawEntrance): EntranceData {
  return {
    batchLine: raw.batchLine,
    renderedAt: Date.now(),
    exams: EXAM_SLUGS.map((slug) => {
      const row = raw.exams.find((e) => e.slug === slug);
      const chapters = raw.chapters[slug] ?? [];
      const q = raw.questions[slug];
      return {
        slug,
        code: EXAM_META[slug].code,
        name: row?.name ?? EXAM_META[slug].name,
        date: row?.date ?? null,
        fee: row?.fee ?? null,
        question: q && q.options.length === 4 ? renderQuestion(q) : null,
        subjects: subjectsFor(EXAM_META[slug].subjects, chapters),
        chapters,
      };
    }),
  };
}

/* ---------------------------------------------------------------- database */

interface ExamRow {
  code: string;
  name: string;
  exam_date: string | null;
  fee: string | number | null;
}
interface QuestionRow extends RawQuestion {
  exam_code: string;
  publish_on: string;
}
interface ChapterRow {
  id: string;
  exam_code: string;
  subject: string;
  name: string;
  priority: number | null;
  subtopics: string[] | null;
  notes_url: string | null;
  practice_url: string | null;
}
interface BatchRow {
  time: string | null;
  branches: { name: string } | null;
}

const slugOf = (code: string): ExamSlug | null => EXAM_SLUGS.find((s) => EXAM_META[s].code === code) ?? null;
const toNumber = (v: string | number | null) => {
  if (v === null) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

/**
 * One cached read for all three exams (the page switches between them without a reload).
 * RLS returns only verified questions whose IST day has come; the newest one per
 * exam is "today's". A failed read throws so the page keeps its last good version.
 */
export const getEntranceData = cache(async (): Promise<EntranceData> => {
  if (isTestCatalog()) return buildEntrance(TEST_ENTRANCE);
  const db = createPublicClient(300, [ENTRANCE_TAG]);
  if (!db) return buildEntrance(FALLBACK_RAW);

  const codes = EXAM_SLUGS.map((s) => EXAM_META[s].code);
  const [exams, questions, chapters, batches] = await Promise.all([
    db.from("exams").select("code, name, exam_date, fee").in("code", codes).returns<ExamRow[]>(),
    db
      .from("dpp_questions")
      .select("id, exam_code, subject, topic, question, options, correct_index, hint, solution, publish_on")
      .in("exam_code", codes)
      .order("publish_on", { ascending: false })
      .order("id", { ascending: false })
      .limit(60)
      .returns<QuestionRow[]>(),
    db
      .from("chapters")
      .select("id, exam_code, subject, name, priority, subtopics, notes_url, practice_url")
      .in("exam_code", codes)
      .order("sort_order")
      .order("name")
      .returns<ChapterRow[]>(),
    db.from("batches").select("time, branches!inner(name)").eq("type", "entrance").returns<BatchRow[]>(),
  ]);

  const failed = [exams, questions, chapters, batches].find((r) => r.error);
  if (failed?.error) throw new Error(`[entrance] read failed: ${failed.error.message}`);

  const raw: RawEntrance = { exams: [], questions: {}, chapters: {}, batchLine: null };

  for (const e of exams.data ?? []) {
    const slug = slugOf(e.code);
    if (slug) raw.exams.push({ slug, name: e.name, date: e.exam_date, fee: toNumber(e.fee) });
  }
  // rows come newest first: keep the first one per exam
  for (const q of questions.data ?? []) {
    const slug = slugOf(q.exam_code);
    if (slug && !raw.questions[slug]) raw.questions[slug] = q;
  }
  for (const c of chapters.data ?? []) {
    const slug = slugOf(c.exam_code);
    if (!slug) continue;
    const p = c.priority;
    (raw.chapters[slug] ??= []).push({
      id: c.id,
      subject: c.subject,
      name: c.name,
      priority: p === 1 || p === 2 || p === 3 ? (p as Priority) : null,
      subtopics: (c.subtopics ?? []).filter(Boolean),
      notesUrl: c.notes_url,
      practiceUrl: c.practice_url,
    });
  }

  const lines = [
    ...new Set(
      (batches.data ?? []).flatMap((b) => (b.branches ? [[b.branches.name, b.time].filter(Boolean).join(" · ")] : [])),
    ),
  ];
  raw.batchLine = lines.length ? lines.join(" / ") : null;

  return buildEntrance(raw);
});
