/**
 * Verified fallback content (Prompt 00, section 12).
 * Used only when the database is not configured or a read fails, so the
 * public site never breaks and never shows invented values.
 * Anything not verified stays null and its block is hidden.
 */
import type { SiteSettings } from "./types";

export const DEFAULT_SETTINGS: SiteSettings = {
  phones: ["+918142625611", "+918142625311"],
  whatsapp: "+918142625611", // confirmed by the user 2026-12-24 (the Malakpet number)
  email: "info.ahmedsinstitute@gmail.com",
  address: "Opp. Sahifa Masjid, Beside SBI Bank, Azampura, Chaderghat, Hyderabad, Telangana 500024",
  social: {},
  sinceYear: 2015,
  defaultStage: "diploma",
};

/** Counts from the verified course lists; replaced by live DB counts when configured. */
export const DEFAULT_HOME_STATS = {
  engineeringBranches: 6, // Civil, CSE, Mechanical, EEE, ECE, AI
  skillCourses: 12, // see Prompt 00 section 12
  entranceExams: 3, // TG EAPCET, TG ECET, POLYCET
} as const;
