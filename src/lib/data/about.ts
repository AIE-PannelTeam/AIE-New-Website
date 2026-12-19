import "server-only";
import { cache } from "react";
import {
  ABOUT_INTRO,
  ABOUT_TAGLINE,
  CAREER_TEXT,
  HIGHLIGHT_NOTES,
  HIGHLIGHTS,
  isDepartment,
  isStream,
  MISSION,
  VISION,
  type AboutData,
  type Leader,
  type StaffType,
  type Teacher,
} from "@/features/about/about";
import { FALLBACK_ABOUT } from "./fallbacks";
import { createPublicClient, isNotMigrated } from "@/lib/supabase/public";
import { isTestCatalog, testAbout } from "./test-catalog";

export { FALLBACK_ABOUT };

/** Cache tag the admin panel revalidates when faculty or the hero photo change. */
export const ABOUT_TAG = "about";

interface FacultyRow {
  id: string;
  name: string;
  role: string;
  qualification: string | null;
  department: string;
  photo_url: string | null;
  photo_consent: boolean;
  topics: string[] | null;
  profile_consent: boolean;
  /** from migration 20261222000001 (missing before it has run) */
  slug?: string | null;
  subjects?: Record<string, unknown> | null;
  staff?: string | null;
  /** from migration 20261224000001 */
  branch_id?: string | null;
}

export const getAboutData = cache(async (): Promise<AboutData> => {
  if (isTestCatalog()) return testAbout();
  const db = createPublicClient(300, [ABOUT_TAG]);
  if (!db) return FALLBACK_ABOUT;

  const [faculty, settings, branches] = await Promise.all([
    db
      .from("faculty")
      .select("*")
      .order("sort_order")
      .order("name")
      .returns<FacultyRow[]>(),
    db.from("settings").select("about_photo_url").eq("id", 1).maybeSingle<{ about_photo_url: string | null }>(),
    db.from("branches").select("id, name").returns<Array<{ id: string; name: string }>>(),
  ]);
  const failed = [faculty, settings, branches].find((r) => r.error);
  if (failed?.error) throw new Error(`[about] read failed: ${failed.error.message}`);

  const branchName = new Map((branches.data ?? []).map((b) => [b.id, b.name]));
  const teachers: Teacher[] = (faculty.data ?? [])
    .filter((f) => isDepartment(f.department))
    .map((f) => ({
      id: f.id,
      name: f.name,
      role: f.role,
      qualification: f.qualification?.trim() || null,
      department: f.department as Teacher["department"],
      // never show a photo without consent (the database also refuses one)
      photoUrl: f.photo_consent ? f.photo_url : null,
      topics: (f.topics ?? []).map((t) => t.trim()).filter(Boolean).slice(0, 3),
      profileConsent: f.profile_consent,
      slug: f.slug ?? null,
      subjects: Object.fromEntries(
        Object.entries(f.subjects ?? {}).filter((e): e is [string, string] => isStream(e[0]) && typeof e[1] === "string" && e[1].trim() !== ""),
      ),
      staff: (["teaching", "office", "leader"] as const).includes(f.staff as StaffType) ? (f.staff as StaffType) : "teaching",
      branch: (f.branch_id && branchName.get(f.branch_id)) || null,
    }));

  const content = await readContent(db);
  return { teachers, photoUrl: settings.data?.about_photo_url || null, ...content };
});

interface SettingsTexts {
  mission?: string | null;
  vision?: string | null;
  highlights?: string[] | null;
  about_tagline?: string | null;
  about_intro?: string[] | null;
  highlight_notes?: string[] | null;
  career_text?: string | null;
}

const lines = (a: string[] | null | undefined) => (a ?? []).map((x) => x.trim()).filter(Boolean);

interface LeaderRow {
  name: string;
  role: string;
  qualification: string | null;
  bio: string[] | null;
  photo: string | null;
  photo_alt: string | null;
}

/** Leaders + mission / vision / highlights (migration 20261221000001); built-in values until it has run. */
async function readContent(db: NonNullable<ReturnType<typeof createPublicClient>>) {
  const [leaders, texts] = await Promise.all([
    db.from("leaders").select("name, role, qualification, bio, photo, photo_alt").eq("published", true).order("sort_order").returns<LeaderRow[]>(),
    db.from("settings").select("*").eq("id", 1).maybeSingle<SettingsTexts>(),
  ]);
  for (const r of [leaders, texts]) {
    if (r.error && !isNotMigrated(r.error.code)) throw new Error(`[about] read failed: ${r.error.message}`);
  }
  const bucket = db.storage.from("site-media");
  const list: Leader[] | null = leaders.error
    ? null
    : (leaders.data ?? []).map((l) => ({
        name: l.name,
        role: l.role,
        qualification: l.qualification?.trim() || null,
        bio: (l.bio ?? []).map((p) => p.trim()).filter(Boolean),
        photoUrl: l.photo ? bucket.getPublicUrl(l.photo).data.publicUrl : null,
        photoAlt: l.photo_alt?.trim() || `Photo of ${l.name}`,
      }));
  const t = texts.data ?? {};
  const highlights = lines(t.highlights);
  const intro = lines(t.about_intro);
  const notes = lines(t.highlight_notes);
  return {
    leaders: list,
    mission: t.mission?.trim() || MISSION,
    vision: t.vision?.trim() || VISION,
    highlights: highlights.length ? highlights : HIGHLIGHTS,
    aboutTagline: t.about_tagline?.trim() || ABOUT_TAGLINE,
    aboutIntro: intro.length ? intro : ABOUT_INTRO,
    // built-in notes only belong to the built-in highlights
    highlightNotes: notes.length ? notes : !highlights.length || highlights.join("|") === HIGHLIGHTS.join("|") ? HIGHLIGHT_NOTES : [],
    careerText: t.career_text?.trim() || CAREER_TEXT,
  };
}
