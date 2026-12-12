import "server-only";
import { createPublicClient } from "@/lib/supabase/public";
import { DEFAULT_HOME_STATS } from "./defaults";
import { getSettings } from "./settings";
import type { HomeStats } from "./types";

/** Gold number strip values: counted from the database, never typed by hand. */
export async function getHomeStats(): Promise<HomeStats> {
  const settings = await getSettings();
  const db = createPublicClient(300, ["programs"]);

  if (!db) {
    return { sinceYear: settings.sinceYear, ...DEFAULT_HOME_STATS };
  }

  const count = async (q: PromiseLike<{ count: number | null; error: { message: string } | null }>) => {
    const { count: n, error } = await q;
    if (error) {
      console.error("[home-stats] count failed:", error.message);
      return null;
    }
    return n;
  };

  const [engineeringBranches, skillCourses, entranceExams] = await Promise.all([
    count(
      db
        .from("streams")
        .select("id, levels!inner(slug)", { count: "exact", head: true })
        .eq("levels.slug", "engineering")
        .eq("active", true),
    ),
    count(db.from("skill_courses").select("id", { count: "exact", head: true }).eq("active", true)),
    count(db.from("exams").select("id", { count: "exact", head: true }).eq("active", true)),
  ]);

  return { sinceYear: settings.sinceYear, engineeringBranches, skillCourses, entranceExams };
}
