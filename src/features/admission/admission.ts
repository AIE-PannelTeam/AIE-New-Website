/**
 * Admission page (Prompt 09): the choices, the message and the map links.
 * Plain data, safe on both server and client.
 */
import type { Catalog, LevelSlug } from "@/features/programs/catalog";
import { SITE } from "@/lib/site";

export const ADMISSION_TITLE = "Admission and Contact | Ahmed's Institute of Excellence";

export interface Choice {
  key: string;
  /** shown in the blank and saved with the enquiry: "Diploma CSE" */
  label: string;
  /** shown on the chip, under its group heading: "CSE" */
  short: string;
  /** how it reads in the message, when different from the label */
  say?: string;
}
export interface ChoiceGroup {
  title: string | null;
  choices: Choice[];
}

/* ------------------------------------------------ "and I study" */

export interface Study extends Choice {
  level: LevelSlug | "passed-out";
}

const LEVEL_NAMES: Array<[Exclude<LevelSlug, "school">, string]> = [
  ["intermediate", "Intermediate"],
  ["diploma", "Diploma"],
  ["engineering", "B.E / B.Tech"],
];

export function studyGroups(streams: Catalog["streams"]): Array<{ title: string | null; choices: Study[] }> {
  return [
    {
      title: "School",
      choices: [8, 9, 10].map((n) => ({ key: `class-${n}`, label: `Class ${n}`, short: `Class ${n}`, level: "school" as const })),
    },
    ...LEVEL_NAMES.map(([level, title]) => ({
      title,
      choices: streams[level].map((s) => ({ key: `${level}-${s.slug}`, label: `${title} ${s.name}`, short: s.name, level })),
    })),
    { title: "Finished", choices: [{ key: "passed-out", label: "Passed out", short: "Passed out", level: "passed-out" as const }] },
  ].filter((g) => g.choices.length > 0);
}

/** Class 8 to 10 and Intermediate students are usually under 18: the box is suggested, the student can change it. */
export const likelyMinor = (s: Study | null) => s?.level === "school" || s?.level === "intermediate";

/* ------------------------------------------------ "I want" */

export const INTERESTS: Choice[] = [
  { key: "school", label: "School coaching", short: "School coaching", say: "school coaching" },
  { key: "board", label: "Board coaching", short: "Board coaching", say: "board exam coaching" },
  { key: "eapcet", label: "TG EAPCET coaching", short: "TG EAPCET" },
  { key: "ecet", label: "TG ECET coaching", short: "TG ECET" },
  { key: "polycet", label: "POLYCET coaching", short: "POLYCET" },
  { key: "semester", label: "Semester subjects", short: "Semester subjects", say: "coaching for my semester subjects" },
  { key: "skill", label: "Job-skill course", short: "Job-skill course", say: "a job-skill course" },
  { key: "guidance", label: "Career guidance", short: "Career guidance", say: "career guidance" },
];

/** What makes sense after each class. No class chosen yet = everything. */
export function interestsFor(study: Study | null): Choice[] {
  const keys = !study
    ? null
    : study.key === "class-10"
      ? ["school", "polycet", "guidance"]
      : study.level === "school"
        ? ["school", "guidance"]
        : study.key === "intermediate-mpc"
          ? ["board", "eapcet", "skill", "guidance"]
          : study.level === "intermediate"
            ? ["board", "skill", "guidance"]
            : study.level === "diploma"
              ? ["semester", "ecet", "skill", "guidance"]
              : study.level === "engineering"
                ? ["semester", "skill", "guidance"]
                : ["eapcet", "ecet", "polycet", "skill", "guidance"];
  return keys ? INTERESTS.filter((i) => keys.includes(i.key)) : INTERESTS;
}

/* ------------------------------------------------ branches */

export interface Branch {
  slug: string;
  name: string;
  address: string | null;
  phone: string | null;
  timings: string | null;
  mapUrl: string | null;
}

export const branchChoice = (b: Branch): Choice => ({ key: b.slug, label: `${b.name} branch`, short: b.name });

/** The institute is listed on Google Maps under its own name. */
const place = (b: Branch) => `${SITE.name}, ${b.address}`;
export const directionsUrl = (b: Branch): string | null =>
  b.mapUrl ?? (b.address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place(b))}` : null);
export const embedUrl = (b: Branch): string | null =>
  b.address ? `https://www.google.com/maps?q=${encodeURIComponent(place(b))}&output=embed` : null;

/* ------------------------------------------------ the message */

export interface Sentence {
  name: string;
  study: Study | null;
  interest: Choice | null;
  branch: Choice | null;
}
/** Plain text, or a blank the student fills (null = still empty). */
export type Piece = string | { blank: string; value: string | null };

export function messagePieces(s: Sentence): Piece[] {
  const passed = s.study?.level === "passed-out";
  return [
    "Hello! I am ",
    { blank: "your name", value: s.name.trim() || null },
    passed ? ". I have " : ", studying ",
    { blank: "your class", value: passed ? "passed out" : (s.study?.label ?? null) },
    ". I want ",
    { blank: "a course", value: s.interest ? (s.interest.say ?? s.interest.label) : null },
    " at ",
    { blank: "a branch", value: s.branch?.label ?? null },
    ". Please call me.",
  ];
}

export function messageText(s: Sentence, publicId?: string): string {
  const text = messagePieces(s)
    .map((p) => (typeof p === "string" ? p : (p.value ?? "")))
    .join("");
  return publicId ? `${text}\nEnquiry number: ${publicId}` : text;
}

/* ------------------------------------------------ page data */

export interface Faq {
  id: string;
  question: string;
  answer: string;
}
export interface AdmissionData {
  streams: Catalog["streams"];
  branches: Branch[];
  /** "24 hours"; null = "soon" */
  callbackTime: string | null;
  /** "Saturday, 5 pm"; null = no demo line */
  demoSlot: string | null;
  faqs: Faq[];
}
