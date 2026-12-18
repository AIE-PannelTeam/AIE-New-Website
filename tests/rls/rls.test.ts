/**
 * Row Level Security check against the configured Supabase project, as a
 * logged-out visitor (anon key only). Read-only: every write attempt here is
 * one the database must refuse, so nothing is ever stored.
 *
 * Run: npm run test:rls   (needs NEXT_PUBLIC_SUPABASE_URL + NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local
 * and the migrations applied)
 */
import { createClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const db = url && key ? createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }) : null;

describe.skipIf(!db)("RLS: logged-out visitor", () => {
  const anon = db!;

  it("can read public settings", async () => {
    const { data, error } = await anon.from("settings").select("id").eq("id", 1);
    expect(error).toBeNull();
    expect(data).toHaveLength(1);
  });

  it("cannot read enquiries", async () => {
    const { data, error } = await anon.from("enquiries").select("id").limit(1);
    // no SELECT privilege at all: permission denied (never an empty "success")
    expect(error).not.toBeNull();
    expect(data).toBeNull();
  });

  it("cannot insert an enquiry directly (only via submit_enquiry)", async () => {
    const { error } = await anon.from("enquiries").insert({
      public_id: "AIE-RLS-TEST",
      name: "RLS Test",
      mobile: "9000000000",
      consent_at: new Date().toISOString(),
      consent_version: "rls-test",
    });
    expect(error).not.toBeNull();
  });

  it("cannot read staff roles", async () => {
    const { data } = await anon.from("user_roles").select("user_id").limit(1);
    expect(data ?? []).toHaveLength(0);
  });

  it("cannot add or change notices", async () => {
    const ins = await anon.from("notices").insert({ type: "event", title: "RLS test notice", status: "open" });
    expect(ins.error).not.toBeNull();
    const upd = await anon.from("notices").update({ title: "hacked" }).neq("status", "x").select("id");
    expect(upd.error !== null || (upd.data ?? []).length === 0).toBe(true);
  });

  it("cannot change settings", async () => {
    const { data, error } = await anon.from("settings").update({ email: "x@example.com" }).eq("id", 1).select("id");
    expect(error !== null || (data ?? []).length === 0).toBe(true);
  });

  it("never sees closed notices", async () => {
    const { data, error } = await anon.from("notices").select("id").eq("status", "closed");
    expect(error).toBeNull();
    expect(data).toHaveLength(0);
  });

  it("cannot read students, marks or the marks upload table", async () => {
    for (const table of ["students", "test_scores", "score_uploads"]) {
      const { data, error } = await anon.from(table).select("*").limit(1);
      expect(error, table).not.toBeNull();
      expect(data, table).toBeNull();
    }
  });

  it("cannot read inactive branches", async () => {
    const { data, error } = await anon.from("branches").select("id").eq("active", false);
    expect(error).toBeNull();
    expect(data).toHaveLength(0);
  });
});
