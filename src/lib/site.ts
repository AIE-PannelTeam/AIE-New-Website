/** Static, non-editable site constants. Anything the office edits lives in the `settings` table. */
export const SITE = {
  name: "Ahmed's Institute of Excellence",
  shortName: "AIE",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  locale: "en_IN",
  erpUrl: "https://erp.ahmedsinstitute.in",
  dppPortalUrl: process.env.NEXT_PUBLIC_DPP_PORTAL_URL ?? "",
} as const;

/** Main navigation, in header order. */
export const NAV_LINKS = [
  { href: "/programs", label: "Programs" },
  { href: "/entrance", label: "Entrance" },
  { href: "/skills", label: "Skills" },
  { href: "/careers", label: "Careers" },
  { href: "/results", label: "Results" },
  { href: "/campus", label: "Campus" },
  { href: "/about", label: "About" },
] as const;
