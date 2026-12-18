import "server-only";
import { cache } from "react";
import { HOME_LINES, isLineKey, type HomeLine } from "@/features/home/homeLines";
import { createPublicClient, isNotMigrated } from "@/lib/supabase/public";

/** Cache tag the admin panel revalidates when a line card changes. */
export const HOME_LINES_TAG = "home-lines";

/** The four line cards on Home (table home_lines); the built-in cards until migration 20261221000001 has run. */
export const getHomeLines = cache(async (): Promise<HomeLine[]> => {
  const db = createPublicClient(300, [HOME_LINES_TAG]);
  if (!db) return HOME_LINES;
  const { data, error } = await db
    .from("home_lines")
    .select("key, title, text, href")
    .order("sort_order")
    .returns<Array<{ key: string; title: string; text: string; href: string }>>();
  if (error) {
    if (isNotMigrated(error.code)) return HOME_LINES;
    throw new Error(`[home] line cards read failed: ${error.message}`);
  }
  const lines = (data ?? []).flatMap((r) => (isLineKey(r.key) ? [{ key: r.key, title: r.title, text: r.text, href: r.href }] : []));
  return lines.length ? lines : HOME_LINES;
});
