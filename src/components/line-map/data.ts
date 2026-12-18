import { ENABLED } from "@/lib/site";
/**
 * AIE Line Map geometry and routes (Prompt 01, S2). viewBox 0 0 1312 520.
 * Pure data, shared by the SVG map, the mobile vertical route and tests.
 */
import type { InterStream, Stage } from "@/lib/data/types";

export const MAP_W = 1312;
export const MAP_H = 520;

export type StationId = "c10" | "inter" | "eapcet" | "polycet" | "diploma" | "ecet" | "be" | "degree" | "skill" | "career";
type Pt = readonly [number, number];

export interface Station {
  id: StationId;
  x: number;
  y: number;
  title: string;
  subtitle: string;
  /** label above or below the dot */
  label: "above" | "below";
  /** moves the label sideways, off a track that leaves the station at an angle */
  dx?: number;
  /** one-line explanation for the station popover */
  info: string;
  /** null = no page to link to (e.g. a disabled page) */
  href: string | null;
}

/** Entrance page is switched off (see ENABLED in site.ts): those stations explain, but link nowhere. */
const ENTRANCE_HREF = ENABLED.entrance ? "/entrance" : null;

export const STATIONS: Record<StationId, Station> = {
  c10: { id: "c10", x: 90, y: 230, title: "Class 10", subtitle: "SSC · ICSE · CBSE", label: "below", dx: -14, info: "Coaching for SSC, ICSE and CBSE students, all subjects.", href: "/programs?level=school" },
  inter: { id: "inter", x: 300, y: 105, title: "Intermediate", subtitle: "MPC · CEC · BiPC", label: "above", info: "Board coaching for MPC, CEC and BiPC.", href: "/programs?level=intermediate" },
  eapcet: { id: "eapcet", x: 520, y: 105, title: "TG EAPCET", subtitle: "entrance", label: "above", info: "Entrance coaching for engineering admission after Inter MPC.", href: ENTRANCE_HREF },
  polycet: { id: "polycet", x: 230, y: 350, title: "POLYCET", subtitle: "entrance", label: "below", info: "Entrance coaching for Diploma admission after Class 10.", href: ENTRANCE_HREF },
  diploma: { id: "diploma", x: 420, y: 350, title: "Diploma", subtitle: "", label: "below", dx: -18, info: "Semester subject coaching for Diploma students.", href: "/programs?level=diploma" },
  ecet: { id: "ecet", x: 660, y: 350, title: "TG ECET", subtitle: "lateral entry", label: "below", info: "Lateral-entry coaching: Diploma holders join B.E in 2nd year.", href: ENTRANCE_HREF },
  be: { id: "be", x: 780, y: 230, title: "B.E / B.Tech", subtitle: "", label: "above", dx: 24, info: "Subject coaching for Civil, CSE, Mechanical, EEE, ECE and AI.", href: "/programs?level=engineering" },
  degree: { id: "degree", x: 600, y: 300, title: "Degree", subtitle: "B.Com · BBA · BA", label: "above", info: "After Inter CEC, most students join a B.Com, BBA or BA degree. Talk to us before you choose.", href: "/careers" },
  skill: { id: "skill", x: 1000, y: 230, title: "Job skills", subtitle: "30–60 day courses", label: "below", dx: 44, info: "Practical job-skill courses such as Python, AutoCAD and ANSYS.", href: "/skills" },
  career: { id: "career", x: 1220, y: 230, title: "Career", subtitle: "", label: "below", info: "Career guidance for your next step after the course.", href: "/careers" },
};

export const STATION_ORDER: StationId[] = ["c10", "inter", "eapcet", "polycet", "diploma", "ecet", "be", "degree", "skill", "career"];

/** Dim background tracks, exactly as specified. */
export const TRACKS = [
  { id: "coral", d: "M90 230 L200 105 H520 L780 230" },
  { id: "sky", d: "M90 230 L200 350 H420" },
  { id: "main", d: "M420 350 H660 L780 230 H1000 H1220" },
  { id: "violet", d: "M420 350 L500 440 H880 L1000 230" },
  /* commerce line for Inter CEC: crosses the ECET and violet lines */
  { id: "commerce", d: "M300 105 L495 300 H860 L900 340 H1040 L1220 230" },
] as const;

/** Track geometry between two neighbouring stations (start point included). */
const SEGMENTS: Record<string, Pt[]> = {
  "c10-inter": [[90, 230], [200, 105], [300, 105]],
  "inter-eapcet": [[300, 105], [520, 105]],
  "eapcet-be": [[520, 105], [780, 230]],
  "c10-polycet": [[90, 230], [200, 350], [230, 350]],
  "polycet-diploma": [[230, 350], [420, 350]],
  "diploma-ecet": [[420, 350], [660, 350]],
  "ecet-be": [[660, 350], [780, 230]],
  "be-skill": [[780, 230], [1000, 230]],
  "skill-career": [[1000, 230], [1220, 230]],
  "inter-degree": [[300, 105], [495, 300], [600, 300]],
  "degree-career": [[600, 300], [860, 300], [900, 340], [1040, 340], [1220, 230]],
  "diploma-skill": [[420, 350], [500, 440], [880, 440], [1000, 230]],
};

export interface Chain {
  stations: StationId[];
  /** SVG path through the stations along the tracks */
  d: string;
  /** distance along the path at which each station sits */
  stationLengths: number[];
  length: number;
}

export function buildChain(stations: StationId[]): Chain {
  const pts: Pt[] = [];
  const stationLengths = [0];
  let length = 0;
  const first = STATIONS[stations[0]!];
  pts.push([first.x, first.y]);

  for (let i = 1; i < stations.length; i++) {
    const key = `${stations[i - 1]}-${stations[i]}`;
    const seg = SEGMENTS[key];
    if (!seg) throw new Error(`Line Map: no track between ${key}`);
    for (let j = 1; j < seg.length; j++) {
      const [ax, ay] = seg[j - 1]!;
      const [bx, by] = seg[j]!;
      length += Math.hypot(bx - ax, by - ay);
      pts.push(seg[j]!);
    }
    stationLengths.push(length);
  }

  const d = pts.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x} ${y}`).join(" ");
  return { stations, d, stationLengths, length };
}

/** Vertical (mobile) route: a station, or a fork of two parallel station lists. */
export type VerticalItem = StationId | { fork: [StationId[], StationId[]] };

export type RouteKey = "class10" | "intermediate-mpc" | "intermediate-mec-cec" | "diploma" | "be" | "skill";

export interface RouteDef {
  key: RouteKey;
  stage: Stage;
  /** "you are here" station */
  here: StationId;
  /** chains drawn in the accent colour; the train runs on the first one */
  chains: Chain[];
  /** dashed light-gold alternative (Diploma -> Job skills) */
  alt: Chain | null;
  /** subtitle overrides for this route */
  subtitles: Partial<Record<StationId, string>>;
  title: string;
  stops: number;
  /** stage text for the WhatsApp message */
  stageLabel: string;
  batchHref: string;
  vertical: VerticalItem[];
}

const ROUTES: Record<RouteKey, RouteDef> = {
  class10: {
    key: "class10",
    stage: "class10",
    here: "c10",
    chains: [
      buildChain(["c10", "inter", "eapcet", "be", "skill", "career"]),
      buildChain(["c10", "polycet", "diploma", "ecet", "be"]),
    ],
    alt: null,
    subtitles: {},
    title: "Class 10 → Inter or Diploma",
    stops: 2,
    stageLabel: "Class 10 finished",
    batchHref: "/programs?level=school",
    vertical: ["c10", { fork: [["inter", "eapcet"], ["polycet", "diploma", "ecet"]] }, "be", "skill", "career"],
  },
  "intermediate-mpc": {
    key: "intermediate-mpc",
    stage: "intermediate",
    here: "inter",
    chains: [buildChain(["inter", "eapcet", "be", "skill", "career"])],
    alt: null,
    subtitles: { be: "joins at 1st year" },
    title: "Inter → EAPCET → B.E",
    stops: 3,
    stageLabel: "Intermediate (MPC)",
    batchHref: "/programs?level=intermediate&stream=mpc",
    vertical: ["inter", "eapcet", "be", "skill", "career"],
  },
  "intermediate-mec-cec": {
    key: "intermediate-mec-cec",
    stage: "intermediate",
    here: "inter",
    chains: [buildChain(["inter", "degree", "career"])],
    alt: null,
    subtitles: { inter: "CEC" },
    title: "Inter → Degree → Career",
    stops: 2,
    stageLabel: "Intermediate (CEC)",
    batchHref: "/programs?level=intermediate&stream=cec",
    vertical: ["inter", "degree", "career"],
  },
  diploma: {
    key: "diploma",
    stage: "diploma",
    here: "diploma",
    chains: [buildChain(["diploma", "ecet", "be", "skill", "career"])],
    alt: buildChain(["diploma", "skill"]),
    subtitles: { be: "joins at 2nd year" },
    title: "Diploma → ECET → B.E",
    stops: 3,
    stageLabel: "Diploma",
    batchHref: "/programs?level=diploma",
    vertical: ["diploma", "ecet", "be", "skill", "career"],
  },
  be: {
    key: "be",
    stage: "be",
    here: "be",
    chains: [buildChain(["be", "skill", "career"])],
    alt: null,
    subtitles: {},
    title: "Subjects → Skills → Career",
    stops: 3,
    stageLabel: "B.E / B.Tech",
    batchHref: "/programs?level=engineering",
    vertical: ["be", "skill", "career"],
  },
  skill: {
    key: "skill",
    stage: "skill",
    here: "skill",
    chains: [buildChain(["skill", "career"])],
    alt: null,
    subtitles: {},
    title: "Skill course → Career",
    stops: 2,
    stageLabel: "Looking for a job skill",
    batchHref: "/skills",
    vertical: ["skill", "career"],
  },
};

export function getRoute(stage: Stage, stream: InterStream = "mpc"): RouteDef {
  if (stage === "intermediate") return ROUTES[stream === "mec-cec" ? "intermediate-mec-cec" : "intermediate-mpc"];
  return ROUTES[stage];
}

/** Every station lit on a route (union of its chains). */
export function routeStations(route: RouteDef): Set<StationId> {
  return new Set(route.chains.flatMap((c) => c.stations));
}

export type RouteLine = "school" | "inter" | "commerce" | "diploma" | "skill";

const ROUTE_LINE: Record<RouteKey, RouteLine> = {
  class10: "school",
  "intermediate-mpc": "inter",
  "intermediate-mec-cec": "commerce",
  diploma: "diploma",
  be: "diploma",
  skill: "skill",
};

/** The line colour a route is drawn in (<div data-route-line> sets --route, see tokens.css). */
export const routeLine = (route: RouteDef): RouteLine => ROUTE_LINE[route.key];

export function whatsappMessage(route: RouteDef): string {
  return `Hello AIE, I am at: ${route.stageLabel}. Please guide me about ${route.title}.`;
}

export const CHIPS: Array<{ stage: Stage; label: string }> = [
  { stage: "class10", label: "I finished Class 10" },
  { stage: "intermediate", label: "I'm in Intermediate" },
  { stage: "diploma", label: "I'm in Diploma" },
  { stage: "be", label: "I'm doing B.E / B.Tech" },
  { stage: "skill", label: "I want a job skill" },
];
