import "server-only";
import { cache } from "react";
import type { CareerBranch, CareersData, Category } from "@/features/careers/careers";
import { FALLBACK_CAREERS } from "./fallbacks";
import { createPublicClient } from "@/lib/supabase/public";
import { isTestCatalog, testCareers } from "./test-catalog";

export { FALLBACK_CAREERS };

/** Cache tag the admin panel revalidates when branches, steps or documents change. */
export const CAREERS_TAG = "careers";


interface BranchRow {
  slug: string;
  name: string;
  full_name: string | null;
  category: Category;
  x: number;
  y: number;
  r: number;
  links: string[] | null;
  study: string[] | null;
  roles: string[] | null;
  after_btech: string[] | null;
  content_published: boolean;
}

const clean = (a: string[] | null) => (a ?? []).map((s) => s.trim()).filter(Boolean);

export const getCareersData = cache(async (): Promise<CareersData> => {
  if (isTestCatalog()) return testCareers();
  const db = createPublicClient(300, [CAREERS_TAG]);
  if (!db) return FALLBACK_CAREERS;

  const [branches, steps, documents, settings] = await Promise.all([
    db
      .from("career_branches")
      .select("slug, name, full_name, category, x, y, r, links, study, roles, after_btech, content_published")
      .order("sort_order")
      .returns<BranchRow[]>(),
    db.from("counselling_steps").select("id, title, help").order("sort_order").returns<Array<{ id: number; title: string; help: string | null }>>(),
    db.from("counselling_documents").select("id, name").order("sort_order").returns<Array<{ id: number; name: string }>>(),
    db.from("settings").select("counselling_url").eq("id", 1).maybeSingle<{ counselling_url: string | null }>(),
  ]);

  const failed = [branches, steps, documents, settings].find((r) => r.error);
  if (failed?.error) throw new Error(`[careers] read failed: ${failed.error.message}`);

  const list: CareerBranch[] = (branches.data ?? []).map((b) => ({
    slug: b.slug,
    name: b.name,
    fullName: b.full_name?.trim() || b.name,
    category: b.category,
    x: b.x,
    y: b.y,
    r: b.r,
    links: clean(b.links),
    // unreviewed content never reaches the page
    study: b.content_published ? clean(b.study) : [],
    roles: b.content_published ? clean(b.roles) : [],
    after: b.content_published ? clean(b.after_btech) : [],
    published: b.content_published,
  }));

  return {
    branches: list.length ? list : FALLBACK_CAREERS.branches,
    steps: (steps.data ?? []).map((s) => ({ id: s.id, title: s.title, help: s.help?.trim() || null })),
    documents: documents.data ?? [],
    counsellingUrl: settings.data?.counselling_url || null,
  };
});
