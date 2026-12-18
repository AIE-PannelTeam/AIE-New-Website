import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/** Table or column not there yet: a migration has not been run on this project. */
export const isNotMigrated = (code: string | undefined) => code === "PGRST205" || code === "42P01" || code === "42703";

/**
 * Read-only client for PUBLIC data on public pages (anon key, RLS applies).
 * No cookies, so pages using it stay statically generated and revalidate.
 * Returns null when Supabase env vars are not set yet (local dev before setup).
 */
export function createPublicClient(revalidateSeconds = 60, tags: string[] = []): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;

  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) =>
        fetch(input, { ...init, next: { revalidate: revalidateSeconds, tags } }),
    },
  });
}
