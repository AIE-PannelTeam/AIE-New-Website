/**
 * Props for <Image> of files in Supabase Storage (events, campus): the browser
 * loads them straight from Storage, not through Next's image optimizer.
 * Why: on some networks (NAT64, addresses in 64:ff9b::/96) the optimizer counts
 * Supabase as a private address and refuses every image. Loading directly
 * changes no security setting; the CSP already allows the Supabase host.
 * Upload photos at a sensible size (about 2000 px wide at most).
 */
export const STORAGE_IMAGE = { unoptimized: true } as const;
