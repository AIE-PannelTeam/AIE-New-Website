/**
 * Ticket logic for the Programs page: selection <-> URL, visible subjects,
 * total, ticket code and the WhatsApp message. Pure functions (unit tested).
 */
import {
  isLevel,
  isTiming,
  levelTab,
  timingByKey,
  TIMINGS,
  type Catalog,
  type CatalogSubject,
  type FeeUnit,
  type LevelSlug,
  type TimingKey,
} from "./catalog";

export interface Selection {
  level: LevelSlug;
  stream: string;
  /** null = all semesters */
  semester: number | null;
  subjectIds: number[];
  /** free-text subject when the list is empty or missing one */
  custom: string;
  timing: TimingKey | null;
  branch: string | null;
}

export interface TicketLine {
  key: string;
  subjectId: number | null;
  name: string;
  fee: number | null;
  unit: FeeUnit;
}

export const CUSTOM_MAX = 80;

/** Old Home links use stream=mec-cec; the builder has MEC and CEC separately. */
const STREAM_ALIASES: Record<string, string> = { "mec-cec": "mec" };

export function defaultSelection(catalog: Catalog, level: LevelSlug = "diploma"): Selection {
  return {
    level,
    stream: catalog.streams[level][0]?.slug ?? "",
    semester: null,
    subjectIds: [],
    custom: "",
    timing: null,
    branch: catalog.branches[0]?.slug ?? null,
  };
}

/** Reads ?level=&stream=&sem=&s=&c=&t=&b= and drops anything not in the catalog. */
export function parseSelection(params: URLSearchParams, catalog: Catalog, fallbackLevel: LevelSlug = "diploma"): Selection {
  const levelParam = params.get("level");
  const level = isLevel(levelParam) ? levelParam : fallbackLevel;
  const sel = defaultSelection(catalog, level);

  const rawStream = params.get("stream") ?? "";
  const stream = STREAM_ALIASES[rawStream] ?? rawStream;
  if (catalog.streams[level].some((s) => s.slug === stream)) sel.stream = stream;

  const sem = Number(params.get("sem"));
  if (Number.isInteger(sem) && sem >= 1 && sem <= levelTab(level).semesters) sel.semester = sem;

  const visible = new Set(visibleSubjects(catalog, sel).map((s) => s.id));
  sel.subjectIds = [...new Set((params.get("s") ?? "").split(",").map(Number))].filter((id) => visible.has(id));

  sel.custom = (params.get("c") ?? "").trim().slice(0, CUSTOM_MAX);

  const t = params.get("t");
  if (isTiming(t)) sel.timing = t;

  const b = params.get("b");
  if (b && catalog.branches.some((x) => x.slug === b)) sel.branch = b;

  return sel;
}

export function selectionToQuery(sel: Selection): string {
  const q = new URLSearchParams();
  q.set("level", sel.level);
  if (sel.stream) q.set("stream", sel.stream);
  if (sel.semester) q.set("sem", String(sel.semester));
  if (sel.subjectIds.length) q.set("s", sel.subjectIds.join(","));
  if (sel.custom) q.set("c", sel.custom);
  if (sel.timing) q.set("t", sel.timing);
  if (sel.branch) q.set("b", sel.branch);
  return q.toString().replace(/%2C/g, ",");
}

/** Subjects for the chosen level + stream (+ semester; null-semester subjects always show). */
export function visibleSubjects(catalog: Catalog, sel: Pick<Selection, "level" | "stream" | "semester">): CatalogSubject[] {
  return catalog.subjects.filter(
    (s) =>
      s.level === sel.level &&
      s.stream === sel.stream &&
      (sel.semester === null || s.semester === null || s.semester === sel.semester),
  );
}

/**
 * Timings to offer at a branch. If the office has entered batches for that
 * branch, only the types with an active batch for this level/stream show.
 * With no batch data for the branch yet, all three verified programme types show.
 */
export function availableTimings(catalog: Catalog, sel: Pick<Selection, "level" | "stream" | "branch">): TimingKey[] {
  const atBranch = catalog.batches.filter((b) => b.branch === sel.branch);
  if (atBranch.length === 0) return TIMINGS.map((t) => t.url);
  return TIMINGS.filter((t) =>
    atBranch.some(
      (b) =>
        b.type === t.type &&
        (b.level === null || b.level === sel.level) &&
        (b.stream === null || b.stream === sel.stream),
    ),
  ).map((t) => t.url);
}

export function ticketLines(catalog: Catalog, sel: Selection): TicketLine[] {
  const byId = new Map(catalog.subjects.map((s) => [s.id, s]));
  const lines: TicketLine[] = sel.subjectIds.flatMap((id) => {
    const s = byId.get(id);
    return s ? [{ key: `s${id}`, subjectId: id, name: s.name, fee: s.fee, unit: s.unit }] : [];
  });
  if (sel.custom) lines.push({ key: "custom", subjectId: null, name: sel.custom, fee: null, unit: "per_subject" });
  return lines;
}

export type Total =
  | { status: "empty" }
  /** at least one fee is not published */
  | { status: "request" }
  /** one part per fee unit, in a fixed order */
  | { status: "ok"; parts: Array<{ unit: FeeUnit; amount: number }> };

export function computeTotal(lines: Array<Pick<TicketLine, "fee" | "unit">>): Total {
  if (lines.length === 0) return { status: "empty" };
  if (lines.some((l) => l.fee === null)) return { status: "request" };
  const order: FeeUnit[] = ["per_subject", "full_course", "per_month"];
  const parts = order
    .map((unit) => ({ unit, amount: lines.filter((l) => l.unit === unit).reduce((a, l) => a + (l.fee ?? 0), 0) }))
    .filter((p) => lines.some((l) => l.unit === p.unit));
  return { status: "ok", parts };
}

/** Indian digit grouping without Intl (same output on server and client): 1234567 -> "12,34,567". */
export function groupIndian(n: number): string {
  const [int = "0", dec] = (Number.isInteger(n) ? String(n) : n.toFixed(2)).split(".");
  const neg = int.startsWith("-");
  const digits = neg ? int.slice(1) : int;
  const last3 = digits.slice(-3);
  const rest = digits.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",");
  return `${neg ? "-" : ""}${rest ? `${rest},` : ""}${last3}${dec ? `.${dec}` : ""}`;
}

export const formatINR = (n: number) => `₹${groupIndian(n)}`;

export const UNIT_SUFFIX: Record<FeeUnit, string> = {
  per_subject: "",
  per_month: " / month",
  full_course: " · full course",
};

export const UNIT_TEXT: Record<FeeUnit, string> = {
  per_subject: "per subject",
  per_month: "per month",
  full_course: "full course",
};

/** Short, stable code for a selection so the office can match WhatsApp and enquiry. */
export function ticketCode(sel: Selection): string {
  const src = `${sel.level}|${sel.stream}|${sel.semester ?? ""}|${[...sel.subjectIds].sort((a, b) => a - b).join(",")}|${sel.custom}|${sel.timing ?? ""}|${sel.branch ?? ""}`;
  let h = 0x811c9dc5;
  for (let i = 0; i < src.length; i++) {
    h ^= src.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return `T-${(h >>> 0).toString(36).toUpperCase().padStart(6, "0").slice(-6)}`;
}

export function streamName(catalog: Catalog, sel: Pick<Selection, "level" | "stream">): string {
  return catalog.streams[sel.level].find((s) => s.slug === sel.stream)?.name ?? "";
}

export function branchName(catalog: Catalog, slug: string | null): string {
  return catalog.branches.find((b) => b.slug === slug)?.name ?? "";
}

export function whatsappTicketMessage(catalog: Catalog, sel: Selection): string {
  const lines = ticketLines(catalog, sel);
  const stream = streamName(catalog, sel);
  return [
    "Hello AIE, I want admission.",
    `Level: ${levelTab(sel.level).label}${sel.semester ? ` (Semester ${sel.semester})` : ""}`,
    `Stream: ${stream || "-"}`,
    `Subjects: ${lines.map((l) => l.name).join(", ") || "-"}`,
    `Timing: ${sel.timing ? timingByKey(sel.timing).label : "-"}`,
    `Branch: ${branchName(catalog, sel.branch) || "-"}`,
    `Ticket: ${ticketCode(sel)}`,
  ].join("\n");
}
