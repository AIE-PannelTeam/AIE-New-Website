/**
 * Props for <Image> of files in Supabase Storage (events, campus, faculty,
 * leaders, toppers ...).
 *
 * On Vercel (AIE_OPTIMIZE_IMAGES=1, set in next.config.ts) the photos go
 * through Next's image optimizer: resized to the screen, WebP, cached at
 * Vercel's edge in Mumbai, so they load fast and only once.
 *
 * Elsewhere they load straight from Storage. Why: on some networks (NAT64,
 * addresses in 64:ff9b::/96) the self-hosted optimizer counts Supabase as a
 * private address and refuses every image. Loading directly changes no
 * security setting; the CSP already allows the Supabase host.
 */
export const STORAGE_IMAGE = { unoptimized: process.env.AIE_OPTIMIZE_IMAGES !== "1" } as const;
