import type { Stage } from "@/lib/data/types";

export type LineKey = "school" | "inter" | "diploma" | "skill";

/** A line card on Home. The office edits title, text and link (table home_lines). */
export interface HomeLine {
  key: LineKey;
  title: string;
  text: string;
  href: string;
}

export const isLineKey = (v: string): v is LineKey => v === "school" || v === "inter" || v === "diploma" || v === "skill";

/** Which chip ("I'm in ...") raises which card: part of the design, not office content. */
export const LINE_STAGES: Record<LineKey, Stage[]> = {
  school: ["class10"],
  inter: ["intermediate"],
  diploma: ["diploma", "be"],
  skill: ["skill"],
};

/** Built-in cards (the same as the migration's first rows). */
export const HOME_LINES: HomeLine[] = [
  { key: "school", title: "School", text: "SSC, ICSE, CBSE · all subjects", href: "/programs?level=school" },
  { key: "inter", title: "Intermediate", text: "MPC, CEC, BiPC · board + EAPCET", href: "/programs?level=intermediate" },
  { key: "diploma", title: "Diploma, B.E & Degree", text: "Civil, CSE, Mech, EEE, ECE, AI · Degree", href: "/programs?level=diploma" },
  { key: "skill", title: "Job Skills", text: "Python, AutoCAD, ANSYS, E-TABS", href: "/skills" },
];
