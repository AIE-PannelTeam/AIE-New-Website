import "server-only";
import { cache } from "react";
import { pickNextBatch, slugify, todayIst, type NextBatch, type SkillCourse, type SkillsData, type SkillWeek } from "@/features/skills/skills";
import { createPublicClient } from "@/lib/supabase/public";
import { FALLBACK_SKILLS } from "./fallbacks";
import { isTestCatalog, testSkills } from "./test-catalog";

export { FALLBACK_SKILLS };

/** Cache tag the admin panel revalidates when skill courses, batches or the certificate line change. */
export const SKILLS_TAG = "skills";


interface CourseRow {
  id: string;
  slug: string | null;
  department: string;
  name: string;
  days: number | null;
  fee: string | number | null;
  syllabus_by_week: unknown;
  tools: string[] | null;
  eligibility: string | null;
}
interface BatchRow {
  skill_course_id: string | null;
  start_date: string | null;
  time: string | null;
  branches: { name: string } | null;
}
interface SettingsRow {
  certificate_note: string | null;
  skills_project_photo_url: string | null;
}

/** Accepts [{title, topics[]}] and ignores anything else, so a bad row never breaks the page. */
export function parseWeeks(raw: unknown): SkillWeek[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((w) => {
    if (!w || typeof w !== "object") return [];
    const { title, topics } = w as { title?: unknown; topics?: unknown };
    if (typeof title !== "string" || !title.trim()) return [];
    return [{ title: title.trim(), topics: Array.isArray(topics) ? topics.filter((t): t is string => typeof t === "string" && !!t.trim()) : [] }];
  });
}

export const getSkillsData = cache(async (): Promise<SkillsData> => {
  if (isTestCatalog()) return testSkills();
  const db = createPublicClient(300, [SKILLS_TAG]);
  if (!db) return FALLBACK_SKILLS;

  const [courses, batches, settings] = await Promise.all([
    db
      .from("skill_courses")
      .select("id, slug, department, name, days, fee, syllabus_by_week, tools, eligibility")
      .order("sort_order")
      .order("name")
      .returns<CourseRow[]>(),
    db.from("batches").select("skill_course_id, start_date, time, branches!inner(name)").eq("type", "job_skill").returns<BatchRow[]>(),
    db.from("settings").select("certificate_note, skills_project_photo_url").eq("id", 1).maybeSingle<SettingsRow>(),
  ]);

  const failed = [courses, batches, settings].find((r) => r.error);
  if (failed?.error) throw new Error(`[skills] read failed: ${failed.error.message}`);

  // Batches for one course, plus "any skill course" batches (no course set) as a fallback.
  const byCourse = new Map<string | null, NextBatch[]>();
  for (const b of batches.data ?? []) {
    if (!b.branches) continue;
    const list = byCourse.get(b.skill_course_id) ?? [];
    list.push({ date: b.start_date, time: b.time, branch: b.branches.name });
    byCourse.set(b.skill_course_id, list);
  }
  const today = todayIst();
  const generic = pickNextBatch(byCourse.get(null) ?? [], today);

  const used = new Set<string>();
  const list: SkillCourse[] = (courses.data ?? []).map((c) => {
    let slug = c.slug || slugify(c.name);
    while (used.has(slug)) slug = `${slug}-2`;
    used.add(slug);
    const fee = c.fee === null ? null : Number(c.fee);
    return {
      slug,
      name: c.name,
      department: c.department,
      days: c.days,
      fee: fee !== null && Number.isFinite(fee) ? fee : null,
      weeks: parseWeeks(c.syllabus_by_week),
      tools: (c.tools ?? []).filter(Boolean),
      eligibility: c.eligibility?.trim() || null,
      nextBatch: pickNextBatch(byCourse.get(c.id) ?? [], today) ?? generic,
    };
  });

  return {
    courses: list.length ? list : FALLBACK_SKILLS.courses,
    certificateNote: settings.data?.certificate_note?.trim() || null,
    projectPhotoUrl: settings.data?.skills_project_photo_url || null,
  };
});
