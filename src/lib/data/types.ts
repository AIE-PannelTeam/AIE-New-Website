export const STAGES = ["class10", "intermediate", "diploma", "be", "skill"] as const;
export type Stage = (typeof STAGES)[number];

export const INTER_STREAMS = ["mpc", "mec-cec"] as const;
export type InterStream = (typeof INTER_STREAMS)[number];

export type SocialLinks = Partial<Record<"instagram" | "youtube" | "facebook" | "linkedin" | "x", string>>;

export interface SiteSettings {
  /** E.164 without spaces, e.g. +918142625611 */
  phones: string[];
  whatsapp: string | null;
  email: string | null;
  address: string | null;
  social: SocialLinks;
  sinceYear: number | null;
  defaultStage: Stage;
}

export type NoticeType = "new_batch" | "result" | "test" | "event";
export type NoticeStatus = "open" | "live" | "soon" | "closed";

export interface Notice {
  id: string;
  type: NoticeType;
  title: string;
  /** ISO date (yyyy-mm-dd) or null when not announced yet */
  date: string | null;
  status: NoticeStatus;
  link: string | null;
  createdAt: string;
}

export interface HomeStats {
  sinceYear: number | null;
  engineeringBranches: number | null;
  skillCourses: number | null;
  entranceExams: number | null;
}

export function isStage(v: unknown): v is Stage {
  return typeof v === "string" && (STAGES as readonly string[]).includes(v);
}

export function isInterStream(v: unknown): v is InterStream {
  return typeof v === "string" && (INTER_STREAMS as readonly string[]).includes(v);
}
