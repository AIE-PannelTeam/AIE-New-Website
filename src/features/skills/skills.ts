/** Skill Courses page (Prompt 04): shared types + lanes. Client-safe. */

export type LaneKey = "cse" | "civil" | "mech";
export type Drawing = "code" | "building" | "gears";

/** department = public.skill_courses.department */
/**
 * department = public.skill_courses.department. `line` = the site's line colour
 * (data-route-line, same colours as the branches on Programs and About), `art` = StreamArt drawing.
 */
export interface Lane {
  key: LaneKey;
  department: string;
  label: string;
  drawing: Drawing;
  tag: string;
  line: "diploma" | "school" | "skill";
  colour: string;
  art: string;
}

export const LANES: Lane[] = [
  { key: "cse", department: "Computer", label: "Computer Science", drawing: "code", tag: "HTML · Python", line: "diploma", colour: "var(--c-line-diploma)", art: "cse" },
  { key: "civil", department: "Civil", label: "Civil", drawing: "building", tag: "AutoCAD · BIM", line: "school", colour: "var(--c-line-school)", art: "civil" },
  { key: "mech", department: "Mechanical", label: "Mechanical", drawing: "gears", tag: "AutoCAD · ANSYS", line: "skill", colour: "var(--c-line-skill)", art: "mechanical" },
];

/** "30 to 60 days" / "30 days"; null when no course in the lane has days. */
export function daysRange(courses: Pick<SkillCourse, "days">[]): string | null {
  const d = courses.map((c) => c.days).filter((x): x is number => x !== null);
  if (d.length === 0) return null;
  const lo = Math.min(...d);
  const hi = Math.max(...d);
  return lo === hi ? `${lo} days` : `${lo} to ${hi} days`;
}

/** Ticks on the card's ruler: one per week, at least 1, at most 12. */
export const weekTicks = (days: number) => Math.min(12, Math.max(1, Math.round(days / 7)));

export interface SkillWeek {
  title: string;
  topics: string[];
}

export interface NextBatch {
  /** "YYYY-MM-DD" or null when not fixed yet */
  date: string | null;
  time: string | null;
  branch: string;
}

export interface SkillCourse {
  slug: string;
  name: string;
  department: string;
  days: number | null;
  fee: number | null;
  weeks: SkillWeek[];
  tools: string[];
  eligibility: string | null;
  nextBatch: NextBatch | null;
}

export interface SkillsData {
  courses: SkillCourse[];
  /** when the certificate is given (office line); null = hidden */
  certificateNote: string | null;
  projectPhotoUrl: string | null;
}

export const skillPath = (slug: string) => `/skills/${slug}`;

export const SKILLS_TITLE = "Python, AutoCAD, ANSYS Courses in Hyderabad | AIE";
export const courseTitle = (name: string) => `${name} Course in Hyderabad | AIE`;

export function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/&/g, " ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

const rupees = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
export const formatFee = (fee: number) => `₹${rupees.format(fee)}`;

/** "60 days · ₹10,000"; parts that are missing are left out. */
export function courseMeta(c: Pick<SkillCourse, "days" | "fee">): string {
  return [c.days ? `${c.days} days` : null, c.fee !== null ? formatFee(c.fee) : "Fee on request"].filter(Boolean).join(" · ");
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "2027-01-12" -> "12 Jan 2027" */
export function formatDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  return m ? `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}` : iso;
}

/** Earliest batch starting today or later (IST); else an undated one. */
export function pickNextBatch(list: NextBatch[], todayIso: string): NextBatch | null {
  const dated = list.filter((b) => b.date && b.date >= todayIso).sort((a, b) => a.date!.localeCompare(b.date!));
  return dated[0] ?? list.find((b) => !b.date) ?? null;
}

export const todayIst = (now = Date.now()) => new Date(now + 5.5 * 3_600_000).toISOString().slice(0, 10);
