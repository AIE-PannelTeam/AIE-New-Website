# AIE Website: Plan and folder map

Source of truth: `docs/prompts/00_Foundation.md` and `docs/prompts/Master_Prompt.md`.
Reference images for each page go in `docs/references/` (they are layout references only; the pink pins and the "Animation Plan" panel are never built).

## Stack decisions (approved 2026-12-07)
| Topic | Choice | Why |
|---|---|---|
| Framework | Next.js 16 App Router, TypeScript 6 strict | TS 7 not yet supported by eslint-config-next |
| Styling | **CSS variables + CSS Modules** (no Tailwind) | tokens live in one file, custom GSAP-heavy design |
| DB / Auth / Storage | NEW Supabase project, Mumbai (ap-south-1), Free plan in dev. Never the ERP database. Schema as SQL migrations in `supabase/migrations/` | user decision |
| Hosting | Not decided. Compare options with monthly cost before deployment (do not assume Vercel) | user decision |
| Secrets | `.env.local` only, filled by the user; `.env.example` lists names | user decision |
| Validation | Zod, shared by client and server | per prompt |
| Motion | GSAP + ScrollTrigger (lazy plugins per page), CSS for small things | per prompt |
| Tests | Vitest (unit), Playwright (e2e, mobile viewports), SQL RLS tests | checklist section 14 |
| Package manager | npm | already installed (Node 24, npm 11) |

## Folder map
```
docs/                     prompts, this plan, reference images
public/
  brand/                  official logo files (light + dark, from office)
  icons/                  favicon, app icons
  og/                     Open Graph images 1200x630
src/
  middleware.ts           security headers, admin auth guard, old-URL redirects helper
  app/
    layout.tsx            fonts, tokens, skip link
    not-found.tsx         "This station doesn't exist." + mini Line Map
    error.tsx, global-error.tsx, offline/
    sitemap.ts, robots.ts
    (public)/             public site: shared Header, Footer, floating WhatsApp
      page.tsx            01 Home
      programs/           02    entrance/  03    skills/   04
      careers/            05    about/     06    results/  07
      campus/             08    admission/ 09
      privacy/ terms/ refund-policy/
    (portal)/learn/       10 Student Portal / DPP (Phase 3), noindex
    admin/                12 Admin, noindex: login, enquiries, programs, branches, notices, settings
    api/enquiries/        enquiry insert endpoint (rate limit, honeypot)
  components/
    layout/               Header, MobileMenu, Footer, FloatingWhatsApp, MobileBottomBar, SkipLink
    ui/                   Button, Chip, Card, Input, Select, Checkbox, Modal, BottomSheet,
                          Toast, Tabs, Skeleton, EmptyState, ErrorState, PhotoFrame
    motion/               RevealOnScroll, SplitFlap, RollingNumber, DrawPath, MagneticButton, Confetti (lazy)
    line-map/             AIE Line Map (signature metro-route SVG)
    forms/                EnquiryForm parts (minor / guardian consent block)
    seo/                  JsonLd helpers
  features/<page>/        page-specific sections (home, programs, admission, admin ...)
  hooks/                  useMotionAllowed, useScrollDirection, useFocusTrap, useScrollLock, usePageVisibility
  lib/
    supabase/             browser, server and service clients
    validation/           Zod schemas (enquiry, admin forms)
    data/                 typed queries (settings, branches, programs, notices ...)
    seo/                  metadata builder, JSON-LD builders
    analytics/            track() with the fixed event names, no personal data
    security/             rate limit, honeypot
    whatsapp.ts, format.ts
  styles/                 tokens.css, globals.css, typography.css, motion.css
  types/                  database.ts (generated from Supabase)
supabase/
  migrations/             schema + RLS policies
  seed.sql                only verified content (section 12)
  tests/                  RLS tests (logged-out cannot read enquiries)
tests/e2e, tests/unit
```

## Build order
Phase 1: 00 Foundation → 12 Admin (Login, Enquiries, Programs & Fees, Branches, Notices, Settings) → 01 Home → 02 Programs → 09 Admission → header link to old DPP portal → 11 Mobile → launch
Phase 2: 03 → 04 → 05 → 06 → 07 → 08, each with its admin module → 11 again
Phase 3: 10 Student Portal. Later: ERP.

## Open questions for the office
- Official logo files (light + dark, transparent)
- Mehdipatnam branch address, timings
- WhatsApp number (which of the two phones?), social links
- Final coaching fee list (not seeded until confirmed)
- Privacy / Terms / Refund policy text
- Old DPP portal URL and access to its code / data structure
- Supabase project: existing account or new one?
