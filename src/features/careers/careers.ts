/** Career Guidance page (Prompt 05): shared types + helpers. Client-safe. */

export type Category = "software" | "core" | "emerging";

export const CATEGORY_CHIPS: Array<{ key: Category | "all"; label: string }> = [
  { key: "all", label: "All Branches" },
  { key: "software", label: "Software & IT" },
  { key: "core", label: "Core Engineering" },
  { key: "emerging", label: "Emerging Tech" },
];

/**
 * Each group has its line colour (the same as on Programs and Skills):
 * Software & IT sky, Core Engineering amber, Emerging Tech violet.
 */
export const CATEGORY_LINE: Record<Category, "diploma" | "commerce" | "skill"> = { software: "diploma", core: "commerce", emerging: "skill" };
export const categoryColour = (c: Category) =>
  ({ software: "var(--c-line-diploma)", core: "var(--c-line-commerce)", emerging: "var(--c-line-skill)" })[c];

/** The drawing for a branch (StreamArt); a branch added later gets the open book. */
const BRANCH_ART: Record<string, string> = {
  cse: "cse",
  it: "cse",
  "ai-ml": "ai",
  "data-science": "bsc-ds",
  ece: "ece",
  eee: "eee",
  mechanical: "mechanical",
  civil: "civil",
  iot: "ece",
};
export const branchArt = (slug: string) => BRANCH_ART[slug] ?? slug;

export interface CareerBranch {
  slug: string;
  /** short name on the star, e.g. "CSE" */
  name: string;
  /** panel heading, e.g. "Computer Science" */
  fullName: string;
  category: Category;
  /** position in the 840 x 620 drawing */
  x: number;
  y: number;
  r: number;
  links: string[];
  study: string[];
  roles: string[];
  after: string[];
  /** false = "Guide coming soon" (content not reviewed yet) */
  published: boolean;
}

export interface CounsellingStep {
  id: number;
  title: string;
  help: string | null;
}

export interface CounsellingDocument {
  id: number;
  name: string;
}

export interface CareersData {
  branches: CareerBranch[];
  steps: CounsellingStep[];
  documents: CounsellingDocument[];
  /** official counselling website (office sets it); null = link hidden */
  counsellingUrl: string | null;
}

export const MAP_W = 840;
export const MAP_H = 620;

export const CAREERS_TITLE = "Engineering Branch and EAPCET Counselling Guide | AIE";

export const hasContent = (b: CareerBranch) => b.published && (b.study.length + b.roles.length + b.after.length > 0);

/** Unique, sorted pairs of linked slugs, both ends present. */
export function edgesOf(branches: CareerBranch[]): Array<[string, string]> {
  const have = new Set(branches.map((b) => b.slug));
  const seen = new Set<string>();
  const out: Array<[string, string]> = [];
  for (const b of branches) {
    for (const l of b.links) {
      if (!have.has(l) || l === b.slug) continue;
      const [a, c] = [b.slug, l].sort() as [string, string];
      const k = `${a}|${c}`;
      if (seen.has(k)) continue;
      seen.add(k);
      out.push([a, c]);
    }
  }
  return out;
}

export function matches(b: CareerBranch, query: string, category: Category | "all"): boolean {
  if (category !== "all" && b.category !== category) return false;
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return [b.name, b.fullName, ...b.study, ...b.roles, ...b.after].some((t) => t.toLowerCase().includes(q));
}

/**
 * Camera for the selected node: zoom up to 1.15 and move towards it, clamped
 * so that no star (or its label) leaves the frame. If all stars cannot fit at
 * 1.15, the zoom is reduced until they do. Returns a translate in drawing units.
 */
const LABEL_HALF = 50; // half the widest label under a star
const LABEL_BELOW = 30; // label height + gap under a star
const EDGE = 8; // breathing room at the frame edge

export function cameraFor(
  b: Pick<CareerBranch, "x" | "y">,
  all: Array<Pick<CareerBranch, "x" | "y" | "r">>,
  want = 1.15,
): { tx: number; ty: number; scale: number } {
  const cx = MAP_W / 2;
  const cy = MAP_H / 2;
  const list = all.length ? all : [{ ...b, r: 0 }];
  const minX = Math.min(...list.map((n) => n.x - Math.max(n.r, LABEL_HALF)));
  const maxX = Math.max(...list.map((n) => n.x + Math.max(n.r, LABEL_HALF)));
  const minY = Math.min(...list.map((n) => n.y - n.r));
  const maxY = Math.max(...list.map((n) => n.y + n.r + LABEL_BELOW));

  const fit = Math.min((MAP_W - 2 * EDGE) / (maxX - minX), (MAP_H - 2 * EDGE) / (maxY - minY));
  const scale = Math.max(1, Math.min(want, fit));

  // allowed translate so the scaled box stays inside [EDGE, size - EDGE]
  const range = (min: number, max: number, c: number, size: number) => {
    const lo = EDGE - c - scale * (min - c);
    const hi = size - EDGE - c - scale * (max - c);
    return lo <= hi ? [lo, hi] : [(lo + hi) / 2, (lo + hi) / 2];
  };
  const [xLo, xHi] = range(minX, maxX, cx, MAP_W);
  const [yLo, yHi] = range(minY, maxY, cy, MAP_H);
  const tx = Math.max(xLo!, Math.min(xHi!, (cx - b.x) * scale));
  const ty = Math.max(yLo!, Math.min(yHi!, (cy - b.y) * scale));
  return { tx, ty, scale };
}

export const guidanceMessage = (branch: string) => `Hello AIE, I want career guidance about ${branch}.`;

/** Deterministic pseudo-random stars (same on server and client, so no hydration mismatch). */
export function makeStars(count: number, seed = 7): Array<{ x: number; y: number; r: number }> {
  let s = seed;
  const rnd = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  return Array.from({ length: count }, () => ({
    x: Math.round(rnd() * MAP_W),
    y: Math.round(rnd() * MAP_H),
    r: Math.round((0.6 + rnd() * 1.2) * 10) / 10,
  }));
}

export const STEPS_KEY = "aie.counselling.steps.v1";
export const DOCS_KEY = "aie.counselling.docs.v1";
