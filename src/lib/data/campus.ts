import "server-only";
import { cache } from "react";
import type { CampusData, CampusMedia, Category } from "@/features/campus/campus";
import { createPublicClient, isNotMigrated } from "@/lib/supabase/public";
import { isTestCatalog, testCampus } from "./test-catalog";

/** Cache tag the admin panel revalidates when campus photos or videos change. */
export const CAMPUS_TAG = "campus";
export const CAMPUS_BUCKET = "campus-media";

const EMPTY: CampusData = { windows: {}, moments: [], title: null };

interface Row {
  id: string;
  kind: "photo" | "video";
  file: string;
  poster: string | null;
  duration_s: number | null;
  alt: string;
  caption: string | null;
  taken_on: string | null;
  category: Category | null;
  window_slot: number | null;
  in_moments: boolean;
  is_title: boolean;
}

/** Published (so consented) photos and videos for /campus. */
export const getCampusData = cache(async (): Promise<CampusData> => {
  if (isTestCatalog()) return testCampus();
  const db = createPublicClient(300, [CAMPUS_TAG]);
  if (!db) return EMPTY;

  const { data, error } = await db
    .from("campus_media")
    .select("id, kind, file, poster, duration_s, alt, caption, taken_on, category, window_slot, in_moments, is_title")
    .eq("published", true)
    .order("sort_order")
    .order("taken_on", { ascending: false, nullsFirst: false })
    .returns<Row[]>();
  if (error) {
    if (!isNotMigrated(error.code)) throw new Error(`[campus] read failed: ${error.message}`);
    console.warn("[campus] campus_media is missing: run migration 20261217000001_campus.sql");
    return EMPTY;
  }

  const bucket = db.storage.from(CAMPUS_BUCKET);
  const urlOf = (file: string) => bucket.getPublicUrl(file).data.publicUrl;
  const media = (r: Row): CampusMedia => ({
    id: r.id,
    kind: r.kind,
    url: urlOf(r.file),
    poster: r.poster && urlOf(r.poster),
    seconds: r.duration_s,
    alt: r.alt,
    caption: r.caption?.trim() || null,
    takenOn: r.taken_on,
    category: r.category,
  });
  const rows = data ?? [];
  const title = rows.find((r) => r.is_title);
  return {
    windows: Object.fromEntries(rows.filter((r) => r.window_slot).map((r) => [r.window_slot, media(r)])),
    moments: rows.filter((r) => r.in_moments).map(media),
    title: title ? media(title) : null,
  };
});
