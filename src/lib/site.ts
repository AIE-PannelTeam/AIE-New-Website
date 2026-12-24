/** Static, non-editable site constants. Anything the office edits lives in the `settings` table. */
export const SITE = {
  name: "Ahmed's Institute of Excellence",
  shortName: "AIE",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  locale: "en_IN",
  erpUrl: "https://erp.ahmedsinstitute.in",
  /** Student Login · DPP (header, menu, footer); the env value overrides it */
  dppPortalUrl: process.env.NEXT_PUBLIC_DPP_PORTAL_URL || "https://dpp.ahmedsinstitute.in/login",
  /** Guess Papers (last link in the header and menu, user request 2026-12-24) */
  guessPapersUrl: "https://contact.ahmedsinstitute.in/?utm_source=website&utm_medium=nav",
} as const;

/**
 * Pages switched off for now (code, data and migrations are kept).
 * Set to true to bring a page back; menu, footer and sitemap follow for Results; for Entrance add them by hand.
 */
export const ENABLED = {
  entrance: false, // Prompt 03, disabled 2026-12-12
  results: true, // Prompt 07, switched back on 2026-12-14 (in the menu as "AIE Results")
} as const;

export interface NavLink {
  href: string;
  label: string;
  /** another site: opens in a new tab */
  external?: boolean;
}

/** Main navigation, in header order. Careers lives in the footer (user request 2026-12-24). */
export const NAV_LINKS: readonly NavLink[] = [
  { href: "/programs", label: "Programs" },
  { href: "/about", label: "About" },
  { href: "/instructors", label: "Instructors" },
  { href: "/skills", label: "Skills" },
  ...(ENABLED.results ? [{ href: "/results", label: "AIE Results" }] : []),
  { href: "/events", label: "Events" },
  { href: "/campus", label: "Campus" },
  { href: SITE.guessPapersUrl, label: "Guess Papers", external: true },
];
