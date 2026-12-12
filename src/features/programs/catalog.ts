/**
 * Programs page (Prompt 02) shared types and fixed lists.
 * Plain data, safe on both server and client.
 */

export const LEVELS = ["school", "intermediate", "diploma", "engineering"] as const;
export type LevelSlug = (typeof LEVELS)[number];

export interface LevelTab {
  slug: LevelSlug;
  /** tab and ticket text */
  label: string;
  /** step 1 heading (mono label) */
  step1: string;
  /** semesters to offer (0 = no semester select) */
  semesters: number;
}

export const LEVEL_TABS: LevelTab[] = [
  { slug: "school", label: "School", step1: "1 · Board", semesters: 0 },
  { slug: "intermediate", label: "Intermediate", step1: "1 · Stream", semesters: 0 },
  { slug: "diploma", label: "Diploma", step1: "1 · Branch", semesters: 6 },
  { slug: "engineering", label: "B.E / B.Tech", step1: "1 · Branch", semesters: 8 },
];

export const levelTab = (slug: LevelSlug): LevelTab => LEVEL_TABS.find((l) => l.slug === slug)!;

export function isLevel(v: unknown): v is LevelSlug {
  return typeof v === "string" && (LEVELS as readonly string[]).includes(v);
}

export type FeeUnit = "per_subject" | "per_month" | "full_course";
export const FEE_UNITS: FeeUnit[] = ["per_subject", "per_month", "full_course"];

export interface CatalogStream {
  slug: string;
  name: string;
}

export interface CatalogSubject {
  id: number;
  level: LevelSlug;
  stream: string;
  /** null = shown for every semester */
  semester: number | null;
  name: string;
  batchDays: number | null;
  /** null = "Fee on request" */
  fee: number | null;
  unit: FeeUnit;
}

export interface CatalogBranch {
  slug: string;
  name: string;
}

export type BatchType = "night" | "day_forwarding" | "job_skill" | "entrance";

export interface CatalogBatch {
  type: BatchType;
  branch: string;
  /** null = every level / every stream */
  level: LevelSlug | null;
  stream: string | null;
}

export interface Catalog {
  streams: Record<LevelSlug, CatalogStream[]>;
  subjects: CatalogSubject[];
  branches: CatalogBranch[];
  batches: CatalogBatch[];
}

/** Timing cards (step 3). `url` is the short form used in ?t= */
export const TIMINGS = [
  { url: "night", type: "night", label: "Night tuition", note: "after college hours", clock: [8, 0] },
  { url: "day", type: "day_forwarding", label: "Day college forwarding", note: "full-day support", clock: [9, 0] },
  { url: "job", type: "job_skill", label: "Job-skill batch", note: "30 to 60 days", clock: [5, 0] },
] as const satisfies ReadonlyArray<{ url: string; type: BatchType; label: string; note: string; clock: readonly [number, number] }>;

export type TimingKey = (typeof TIMINGS)[number]["url"];

export const timingByKey = (k: TimingKey) => TIMINGS.find((t) => t.url === k)!;

export function isTiming(v: unknown): v is TimingKey {
  return typeof v === "string" && TIMINGS.some((t) => t.url === v);
}

/**
 * Verified fallback (Prompt 00 section 12 + Prompt 02 step 1 lists): used when
 * the database is not configured. No subjects, fees or batches are invented.
 */
const BRANCHES_6: CatalogStream[] = [
  { slug: "cse", name: "CSE" },
  { slug: "civil", name: "Civil" },
  { slug: "mechanical", name: "Mechanical" },
  { slug: "eee", name: "EEE" },
  { slug: "ece", name: "ECE" },
  { slug: "ai", name: "AI" },
];

export const FALLBACK_CATALOG: Catalog = {
  streams: {
    school: [
      { slug: "ssc", name: "SSC" },
      { slug: "icse", name: "ICSE" },
      { slug: "cbse", name: "CBSE" },
    ],
    intermediate: [
      { slug: "mpc", name: "MPC" },
      { slug: "mec", name: "MEC" },
      { slug: "cec", name: "CEC" },
    ],
    diploma: BRANCHES_6,
    engineering: BRANCHES_6,
  },
  subjects: [],
  branches: [{ slug: "malakpet", name: "Malakpet (Chaderghat)" }],
  batches: [],
};
