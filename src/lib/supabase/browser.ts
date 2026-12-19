"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

/**
 * Browser client for the admin panel's uploads: the file goes straight to
 * Supabase Storage with the signed-in admin's session (Storage policies only
 * let admins write). Server actions do everything else.
 */
export function browserClient(): SupabaseClient {
  if (client) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error("Supabase is not configured (.env.local).");
  client = createBrowserClient(url, key);
  return client;
}
