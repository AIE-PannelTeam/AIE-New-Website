import "server-only";
import { cache } from "react";
import {
  BUILT_IN_BOARD_SUBJECTS,
  BUILT_IN_DIPLOMA_SUBJECTS,
  FALLBACK_CATALOG,
  FEE_UNITS,
  isLevel,
  LEVELS,
  type BatchType,
  type Catalog,
  type CatalogBatch,
  type CatalogSubject,
  type FeeUnit,
  type LevelSlug,
  type Scheme,
  type SubjectKind,
  type TimingKey,
  isTiming,
} from "@/features/programs/catalog";
import { withSkillCourses } from "@/features/programs/catalog";
import { createPublicClient, isNotMigrated } from "@/lib/supabase/public";
import { getSkillsData } from "./skills";
import { isTestCatalog, TEST_CATALOG } from "./test-catalog";

/** Cache tag the admin panel revalidates when fees / subjects / batches change. */
export const PROGRAMS_TAG = "programs";

const KINDS: SubjectKind[] = ["theory", "lab", "elective", "project"];

interface StreamRow {
  slug: string;
  name: string;
  sort_order: number;
  levels: { slug: string } | null;
}
interface SubjectRow {
  id: number;
  name: string;
  semester: number | null;
  scheme?: string | null;
  code?: string | null;
  kind?: string | null;
  batch_days: number | null;
  fee: string | number | null;
  fee_unit: string;
  streams: { slug: string; levels: { slug: string } | null } | null;
}
interface BranchRow {
  slug: string | null;
  name: string;
}
interface BatchRow {
  type: string;
  branches: { slug: string | null } | null;
  levels: { slug: string } | null;
  streams: { slug: string } | null;
}

/**
 * Everything the batch builder needs, in one cached read. Falls back to the
 * verified lists (no subjects, no fees) when the database is not configured.
 * A failed read throws so the page keeps its last good static version.
 */
export const getProgramsCatalog = cache(async (): Promise<Catalog> => {
  const [catalog, skills] = await Promise.all([readCatalog(), getSkillsData()]);
  return withSkillCourses(catalog, skills.courses);
});

async function readCatalog(): Promise<Catalog> {
  if (isTestCatalog()) return TEST_CATALOG;
  const db = createPublicClient(300, [PROGRAMS_TAG]);
  if (!db) return FALLBACK_CATALOG;

  const [streams, subjects, branches, batches] = await Promise.all([
    db.from("streams").select("slug, name, sort_order, levels!inner(slug)").order("sort_order").returns<StreamRow[]>(),
    db
      .from("subjects")
      .select("*, streams!inner(slug, levels!inner(slug))")
      .order("sort_order")
      .order("name")
      .returns<SubjectRow[]>(),
    db.from("branches").select("slug, name").not("slug", "is", null).order("sort_order").returns<BranchRow[]>(),
    db.from("batches").select("type, branches!inner(slug), levels(slug), streams(slug)").returns<BatchRow[]>(),
  ]);

  const failed = [streams, subjects, branches, batches].find((r) => r.error);
  const { schemes, levelTimings } = await readSchemesAndTimings(db);
  if (failed?.error) throw new Error(`[programs] read failed: ${failed.error.message}`);

  const byLevel = Object.fromEntries(LEVELS.map((l) => [l, [] as Catalog["streams"][LevelSlug]])) as Catalog["streams"];
  for (const s of streams.data ?? []) {
    const level = s.levels?.slug;
    if (isLevel(level)) byLevel[level].push({ slug: s.slug, name: s.name });
  }
  // A level with no streams in the DB keeps the verified list so step 1 never empties.
  for (const l of LEVELS) if (byLevel[l].length === 0) byLevel[l] = FALLBACK_CATALOG.streams[l];
  // Until 20261219000001 has run the database still lists MEC: use MPC, CEC, BiPC.
  if (!byLevel.intermediate.some((s) => s.slug === "bipc")) byLevel.intermediate = FALLBACK_CATALOG.streams.intermediate;

  const subjectList: CatalogSubject[] = (subjects.data ?? []).flatMap((s) => {
    const level = s.streams?.levels?.slug;
    if (!isLevel(level) || !s.streams) return [];
    const fee = s.fee === null ? null : Number(s.fee);
    return [
      {
        id: s.id,
        level,
        stream: s.streams.slug,
        semester: s.semester,
        scheme: s.scheme ?? null,
        code: s.code ?? null,
        kind: (KINDS as string[]).includes(s.kind ?? "") ? (s.kind as SubjectKind) : "theory",
        name: s.name,
        batchDays: s.batch_days,
        fee: fee !== null && Number.isFinite(fee) ? fee : null,
        unit: (FEE_UNITS as string[]).includes(s.fee_unit) ? (s.fee_unit as FeeUnit) : "per_subject",
      },
    ];
  });

  // Until 20261219000001 has run the database has no Diploma syllabus: use the built-in copy.
  if (!subjectList.some((s) => s.scheme)) subjectList.push(...BUILT_IN_DIPLOMA_SUBJECTS);
  for (const level of ["school", "intermediate"] as const) {
    if (!subjectList.some((s) => s.level === level)) subjectList.push(...BUILT_IN_BOARD_SUBJECTS.filter((s) => s.level === level));
  }

  const branchList = (branches.data ?? []).flatMap((b) => (b.slug ? [{ slug: b.slug, name: b.name }] : []));

  const batchList: CatalogBatch[] = (batches.data ?? []).flatMap((b) => {
    const branch = b.branches?.slug;
    if (!branch) return [];
    const level = b.levels?.slug;
    return [
      {
        type: b.type as BatchType,
        branch,
        level: isLevel(level) ? level : null,
        stream: b.streams?.slug ?? null,
      },
    ];
  });

  return {
    streams: byLevel,
    schemes,
    levelTimings,
    subjects: subjectList,
    branches: branchList.length ? branchList : FALLBACK_CATALOG.branches,
    batches: batchList,
  };
}

interface SchemeRow {
  slug: string;
  label: string;
  note: string | null;
  semesters: Array<{ value: number; label: string }> | null;
}

/**
 * Diploma schemes (table diploma_schemes) and the timings each level offers
 * (levels.timings). Until migration 20261221000001 has run, the built-in lists.
 */
async function readSchemesAndTimings(db: NonNullable<ReturnType<typeof createPublicClient>>) {
  const [schemes, levels] = await Promise.all([
    db.from("diploma_schemes").select("slug, label, note, semesters").order("sort_order").returns<SchemeRow[]>(),
    db.from("levels").select("slug, timings").returns<Array<{ slug: string; timings: string[] | null }>>(),
  ]);
  for (const r of [schemes, levels]) {
    if (r.error && !isNotMigrated(r.error.code)) throw new Error(`[programs] read failed: ${r.error.message}`);
  }

  const list: Scheme[] = (schemes.data ?? []).flatMap((r) => {
    const sems = (r.semesters ?? []).filter((x) => Number.isInteger(x?.value) && typeof x?.label === "string");
    return sems.length ? [{ slug: r.slug, label: r.label, note: r.note ?? "", semesters: sems }] : [];
  });

  const levelTimings = { ...FALLBACK_CATALOG.levelTimings };
  for (const l of levels.data ?? []) {
    const t = (l.timings ?? []).filter((x): x is TimingKey => isTiming(x));
    if (isLevel(l.slug) && t.length) levelTimings[l.slug] = t;
  }
  return { schemes: list.length ? list : FALLBACK_CATALOG.schemes, levelTimings };
}
