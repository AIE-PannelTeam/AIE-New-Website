/** Static, non-editable site constants. Anything the office edits lives in the `settings` table. */
export const SITE = {
  name: "Ahmed's Institute of Excellence",
  shortName: "AIE",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  locale: "en_IN",
  erpUrl: "https://erp.ahmedsinstitute.in",
  /** Student Login · DPP (header, menu, footer); the env value overrides it */
  dppPortalUrl: process.env.NEXT_PUBLIC_DPP_PORTAL_URL || "https://dpp.ahmedsinstitute.in/login",
} as const;

/**
 * Pages switched off for now (code, data and migrations are kept).
 * Set to true to bring a page back; menu, footer and sitemap follow for Results; for Entrance add them by hand.
 */
export const ENABLED = {
  entrance: false, // Prompt 03, disabled 2026-12-12
  results: true, // Prompt 07, switched back on 2026-12-14 (in the menu as "AIE Results")
} as const;

/** Main navigation, in header order. */
export const NAV_LINKS = [
  { href: "/programs", label: "Programs" },
  { href: "/about", label: "About" },
  { href: "/instructors", label: "Instructors" },
  { href: "/skills", label: "Skills" },
  { href: "/careers", label: "Careers" },
  ...(ENABLED.results ? [{ href: "/results", label: "AIE Results" }] : []),
  { href: "/events", label: "Events" },
  { href: "/campus", label: "Campus" },
] as const;
