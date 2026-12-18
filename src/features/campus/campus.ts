/** Campus Life (Prompt 08): shared types and pure helpers (server + client). */

export const CAMPUS_TITLE = "Campus Life, Labs and Events | AIE Hyderabad";

export type Category = "classes" | "labs" | "events";
export type Filter = "all" | Category | "videos";
export const FILTERS: Array<{ key: Filter; label: string }> = [
  { key: "all", label: "All" },
  { key: "classes", label: "Classes" },
  { key: "labs", label: "Labs" },
  { key: "events", label: "Events" },
  { key: "videos", label: "Videos" },
];

export interface CampusMedia {
  id: string;
  kind: "photo" | "video";
  url: string;
  /** still picture of a video */
  poster: string | null;
  seconds: number | null;
  alt: string;
  caption: string | null;
  /** yyyy-mm-dd */
  takenOn: string | null;
  category: Category | null;
}

export interface CampusData {
  /** photo per train window, by slot number */
  windows: Record<number, CampusMedia>;
  moments: CampusMedia[];
  /** photo or short silent video shown inside the title letters */
  title: CampusMedia | null;
}

/** The six train windows in day order. The label shows until the office adds a photo of that scene. */
export const SCENES = [
  "Entrance gate, morning",
  "Classroom in session",
  "Computer lab",
  "Drawing / CAD practice",
  "Test hall",
  "Night tuition",
] as const;

export interface TrainWindow {
  slot: number;
  label: string;
  photo: CampusMedia | null;
}

/** Always the six scenes; slots 7 and 8 only when they have a photo. */
export function trainWindows(windows: CampusData["windows"]): TrainWindow[] {
  const six: TrainWindow[] = SCENES.map((label, i) => ({ slot: i + 1, label, photo: windows[i + 1] ?? null }));
  const extra = [7, 8].flatMap((slot) => (windows[slot] ? [{ slot, label: windows[slot].alt, photo: windows[slot] }] : []));
  return [...six, ...extra];
}

/** Day line: where each stop sits along the line (0 to 1). */
export const DAY = [
  { at: 0, time: "Morning", what: "Day college forwarding" },
  { at: 0.271, time: "Afternoon", what: "Practical courses" },
  { at: 0.543, time: "Evening", what: "Weekly tests" },
  { at: 0.814, time: "Night", what: "Night tuition" },
] as const;

/** The last stop the day has reached. */
export function activeStop(p: number): number {
  return DAY.reduce((found, s, i) => (p >= s.at - 0.001 ? i : found), 0);
}

/** Strength (0 to 1) of each stop's sky tint: neighbours cross-fade, night stays. */
export function skyLevels(p: number): number[] {
  return DAY.map((s, i) => (i === DAY.length - 1 && p > s.at ? 1 : Math.max(0, 1 - Math.abs(p - s.at) / 0.271)));
}

/** One tile of the Moments grid; media null = empty frame that names what is missing. */
export interface Moment {
  id: string;
  label: string;
  category: Category | null;
  video: boolean;
  media: CampusMedia | null;
}

const WAITING: Moment[] = [
  { id: "w1", label: "Annual function", category: "events", video: false, media: null },
  { id: "w2", label: "Certificate day", category: "events", video: false, media: null },
  { id: "w3", label: "Seminar", category: "events", video: false, media: null },
  { id: "w4", label: "Test hall", category: "classes", video: false, media: null },
  { id: "w5", label: "Student story", category: null, video: true, media: null },
];

export function momentsFrom(media: CampusMedia[]): Moment[] {
  if (media.length === 0) return WAITING;
  return media.map((m) => ({ id: m.id, label: m.caption ?? m.alt, category: m.category, video: m.kind === "video", media: m }));
}

export const matches = (m: Moment, f: Filter) => f === "all" || (f === "videos" ? m.video : m.category === f);

/**
 * Desktop grid, repeating every 5 tiles (4 columns, 2 rows per group):
 * tall, tall, two short ones stacked, tall. A last group of 3 gets no gap.
 */
export function bento(i: number, total: number): { col: number; row: number; span: 1 | 2 } {
  const group = Math.floor(i / 5);
  const k = i % 5;
  const inGroup = Math.min(5, total - group * 5);
  return {
    col: [1, 2, 3, 3, 4][k]!,
    row: group * 2 + 1 + (k === 3 ? 1 : 0),
    span: k === 3 || (k === 2 && inGroup > 3) ? 1 : 2,
  };
}

/** 75 -> "1:15". */
export const duration = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export const mediaDate = (d: string | null) =>
  d
    ? new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`))
    : null;
