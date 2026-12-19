import "server-only";
import { cache } from "react";
import { isTopperCourse, type AieExam, type ExamStatus, type ResultsData, type Review } from "@/features/results/results";
import { FALLBACK_RESULTS } from "./fallbacks";
import { createPublicClient, isNotMigrated } from "@/lib/supabase/public";
import { isTestCatalog, testResults } from "./test-catalog";

export { FALLBACK_RESULTS };

/** Cache tag the admin panel revalidates when exams, toppers or reviews change. */
export const RESULTS_TAG = "results";

interface ExamRow {
  code: string;
  name: string;
  audience: string | null;
  held_on: string;
  status: ExamStatus;
  updated_at: string;
}

/** Exams held at AIE, newest first. Short cache: also polled by the page for status changes. */
export async function getExams(): Promise<{ exams: AieExam[]; updatedAt: string | null }> {
  if (isTestCatalog()) {
    const t = testResults();
    return { exams: t.exams, updatedAt: t.examsUpdatedAt };
  }
  const none = { exams: FALLBACK_RESULTS.exams, updatedAt: null };
  const db = createPublicClient(60, [RESULTS_TAG]);
  if (!db) return none;
  const { data, error } = await db
    .from("aie_exams")
    .select("code, name, audience, held_on, status, updated_at")
    .eq("published", true)
    .order("held_on", { ascending: false })
    .order("name")
    .returns<ExamRow[]>();
  if (error) {
    if (!isNotMigrated(error.code)) throw new Error(`[results] exams read failed: ${error.message}`);
    console.warn("[results] aie_exams is missing: run migration 20261216000001_aie_exams.sql");
    return none;
  }
  const rows = data ?? [];
  return {
    exams: rows.map((r) => ({ code: r.code, name: r.name, audience: r.audience, heldOn: r.held_on, status: r.status })),
    updatedAt: rows.reduce<string | null>((m, r) => (!m || r.updated_at > m ? r.updated_at : m), null),
  };
}

/** Reviews the office publishes come first; the three built-in ones stay unless the office adds its own copy of one. */
const withStarters = (published: Review[]): Review[] => [
  ...published,
  ...FALLBACK_RESULTS.reviews.filter((r) => !published.some((p) => p.author === r.author)),
];

export const getResultsData = cache(async (): Promise<ResultsData> => {
  if (isTestCatalog()) return testResults();
  const db = createPublicClient(300, [RESULTS_TAG]);
  if (!db) return FALLBACK_RESULTS;

  type TopperRow = { id: string; name: string; exam: string; year: number; marks: string; rank: number; photo_url: string | null; course?: string | null; branch?: string | null };
  const readToppers = (cols: string) =>
    db.from("toppers").select(cols).eq("published", true).order("year", { ascending: false }).order("rank").returns<TopperRow[]>();

  const [exams, toppersRead, reviews] = await Promise.all([
    getExams(),
    readToppers("id, name, exam, year, marks, rank, photo_url, course, branch"),
    db
      .from("google_reviews")
      .select("id, author, text, rating")
      .eq("published", true)
      .order("sort_order")
      .returns<Array<{ id: string; author: string; text: string; rating: number }>>(),
  ]);
  let toppers = toppersRead;
  if (toppers.error && isNotMigrated(toppers.error.code)) {
    console.warn("[results] toppers.course is missing: run migration 20261223000001_toppers_filter.sql");
    toppers = await readToppers("id, name, exam, year, marks, rank, photo_url");
  }
  const failed = [toppers, reviews].find((r) => r.error);
  if (failed?.error) throw new Error(`[results] read failed: ${failed.error.message}`);

  return {
    exams: exams.exams,
    examsUpdatedAt: exams.updatedAt,
    toppers: (toppers.data ?? []).map((t) => ({
      id: t.id,
      name: t.name,
      exam: t.exam,
      year: t.year,
      marks: t.marks,
      rank: t.rank,
      photoUrl: t.photo_url,
      course: isTopperCourse(t.course) ? t.course : null,
      branch: t.branch ?? null,
    })),
    reviews: withStarters(reviews.data ?? []),
  };
});
