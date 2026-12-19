import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { cache } from "react";
import { createSessionClient } from "@/lib/supabase/server";

export interface AdminSession {
  db: SupabaseClient;
  email: string;
}

/** The signed-in user if they have the admin role, else null. Checked with the Auth server, not just the cookie. */
export const getAdmin = cache(async (): Promise<AdminSession | null> => {
  const db = await createSessionClient();
  if (!db) return null;
  const { data, error } = await db.auth.getUser();
  if (error || !data.user) return null;
  const { data: isAdmin } = await db.rpc("has_role", { r: "admin" });
  if (isAdmin !== true) return null;
  return { db, email: data.user.email ?? "" };
});

/** For admin pages: the admin's session, or off to the login page. */
export async function requireAdmin(): Promise<AdminSession> {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}
