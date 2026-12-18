import "server-only";
import { cache } from "react";
import type { AdmissionData, Branch, Faq } from "@/features/admission/admission";
import { createPublicClient, isNotMigrated } from "@/lib/supabase/public";
import { DEFAULT_SETTINGS } from "./defaults";
import { getProgramsCatalog, PROGRAMS_TAG } from "./programs";
import { isTestCatalog, testAdmission } from "./test-catalog";

/** Cache tag the admin panel revalidates when branches, answers or call-back times change. */
export const ADMISSION_TAG = "admission";

interface BranchRow {
  slug: string;
  name: string;
  address: string | null;
  phone: string | null;
  timings: string | null;
  map_url: string | null;
}

/**
 * Verified details only (Prompt 09). Map links: the Google Maps pins the user sent on 2026-12-18
 * and Mehdipatnam's written address (sent the same day).
 */
const FALLBACK_BRANCHES: Branch[] = [
  { slug: "malakpet", name: "Malakpet (Chaderghat)", address: DEFAULT_SETTINGS.address, phone: "+918142625611", timings: null, mapUrl: "https://maps.app.goo.gl/bRXz9NGzeNvgxSaSA" },
  { slug: "mehdipatnam", name: "Mehdipatnam", address: "Happy Scholars School, Asif Nagar Rd, Sri Ram Nagar Colony, MIGH Colony, Mehdipatnam, Hyderabad, Telangana 500006", phone: "+918142625311", timings: null, mapUrl: "https://maps.app.goo.gl/Cwymz1LrXeQt9rtP8" },
];

const toBranch = (b: BranchRow): Branch => ({
  slug: b.slug,
  name: b.name,
  address: b.address || null,
  phone: b.phone || null,
  timings: b.timings || null,
  mapUrl: https(b.map_url),
});

/** Active branches with address and map link: footer, About. A failed read keeps the built-in list. */
export const getBranches = cache(async (): Promise<Branch[]> => {
  if (isTestCatalog()) return testAdmission().branches;
  const db = createPublicClient(300, [ADMISSION_TAG]);
  if (!db) return FALLBACK_BRANCHES;
  const { data, error } = await db
    .from("branches")
    .select("slug, name, address, phone, timings, map_url")
    .not("slug", "is", null)
    .order("sort_order")
    .returns<BranchRow[]>();
  if (error) {
    console.error("[branches] read failed:", error.message);
    return FALLBACK_BRANCHES;
  }
  return data.length ? data.map(toBranch) : FALLBACK_BRANCHES;
});

const https = (url: string | null) => (url && /^https:\/\//.test(url) ? url : null);

export const getAdmissionData = cache(async (): Promise<AdmissionData> => {
  const { streams } = await getProgramsCatalog();
  if (isTestCatalog()) return { streams, ...testAdmission() };
  const db = createPublicClient(300, [ADMISSION_TAG, PROGRAMS_TAG]);
  if (!db) return { streams, branches: FALLBACK_BRANCHES, callbackTime: null, demoSlot: null, faqs: [] };

  const [branches, extra, faqs] = await Promise.all([
    db.from("branches").select("slug, name, address, phone, timings, map_url").not("slug", "is", null).order("sort_order").returns<BranchRow[]>(),
    db.from("settings").select("callback_time, demo_slot").eq("id", 1).maybeSingle<{ callback_time: string | null; demo_slot: string | null }>(),
    db.from("faqs").select("id, question, answer").eq("published", true).order("sort_order").returns<Faq[]>(),
  ]);
  // the last good static page stays up if the branches cannot be read
  if (branches.error) throw new Error(`[admission] read failed: ${branches.error.message}`);
  for (const r of [extra, faqs]) if (r.error && !isNotMigrated(r.error.code)) console.error("[admission] read failed:", r.error.message);

  return {
    streams,
    branches: branches.data.length
      ? branches.data.map(toBranch)
      : FALLBACK_BRANCHES,
    callbackTime: extra.data?.callback_time || null,
    demoSlot: extra.data?.demo_slot || null,
    faqs: faqs.data ?? [],
  };
});
