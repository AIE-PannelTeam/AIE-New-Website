import "server-only";
import { cache } from "react";
import {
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
} from "@/features/programs/catalog";
import { createPublicClient } from "@/lib/supabase/public";
import { isTestCatalog, TEST_CATALOG } from "./test-catalog";

/** Cache tag the admin panel revalidates when fees / subjects / batches change. */
export const PROGRAMS_TAG = "programs";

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
  if (isTestCatalog()) return TEST_CATALOG;
  const db = createPublicClient(300, [PROGRAMS_TAG]);
  if (!db) return FALLBACK_CATALOG;

  const [streams, subjects, branches, batches] = await Promise.all([
    db.from("streams").select("slug, name, sort_order, levels!inner(slug)").order("sort_order").returns<StreamRow[]>(),
    db
      .from("subjects")
      .select("id, name, semester, batch_days, fee, fee_unit, streams!inner(slug, levels!inner(slug))")
      .order("sort_order")
      .order("name")
      .returns<SubjectRow[]>(),
    db.from("branches").select("slug, name").not("slug", "is", null).order("sort_order").returns<BranchRow[]>(),
    db.from("batches").select("type, branches!inner(slug), levels(slug), streams(slug)").returns<BatchRow[]>(),
  ]);

  const failed = [streams, subjects, branches, batches].find((r) => r.error);
  if (failed?.error) throw new Error(`[programs] read failed: ${failed.error.message}`);

  const byLevel = Object.fromEntries(LEVELS.map((l) => [l, [] as Catalog["streams"][LevelSlug]])) as Catalog["streams"];
  for (const s of streams.data ?? []) {
    const level = s.levels?.slug;
    if (isLevel(level)) byLevel[level].push({ slug: s.slug, name: s.name });
  }
  // A level with no streams in the DB keeps the verified list so step 1 never empties.
  for (const l of LEVELS) if (byLevel[l].length === 0) byLevel[l] = FALLBACK_CATALOG.streams[l];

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
        name: s.name,
        batchDays: s.batch_days,
        fee: fee !== null && Number.isFinite(fee) ? fee : null,
        unit: (FEE_UNITS as string[]).includes(s.fee_unit) ? (s.fee_unit as FeeUnit) : "per_subject",
      },
    ];
  });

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
    subjects: subjectList,
    branches: branchList.length ? branchList : FALLBACK_CATALOG.branches,
    batches: batchList,
  };
});
