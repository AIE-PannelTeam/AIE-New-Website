import { createHash } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { LOOKUP_MESSAGES, lookupSchema, type LookupResponse } from "@/features/results/results";
import { isTestCatalog, testLookup } from "@/lib/data/test-catalog";
import { createLimiter } from "@/lib/security/rate-limit";
import { ENABLED } from "@/lib/site";
import { createAnonServerClient } from "@/lib/supabase/anon-server";

/**
 * POST /api/results/lookup: a student's AIE test scores.
 * Never marks from the ID alone: ID + date of birth + last 4 digits of the registered mobile.
 * - same answer for an unknown ID and wrong details (IDs can't be guessed)
 * - 5 wrong tries in 15 minutes locks that ID (and that visitor) for 15 minutes (database)
 * - per-visitor request limit here
 * - never cached, ID never in a URL (POST body only)
 */
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store, private", "X-Robots-Tag": "noindex" };

// Per-visitor limit: 10 requests / 10 minutes (per server instance).
const limited = createLimiter(10, 10 * 60 * 1000);

const reply = (body: LookupResponse, status = 200) => NextResponse.json(body, { status, headers: NO_STORE });
const fail = (s: "failed" | "locked" | "unavailable" | "invalid", status = 200) => reply({ status: s, message: LOOKUP_MESSAGES[s] }, status);

export async function POST(req: NextRequest) {
  if (!ENABLED.results) return NextResponse.json({ error: "not found" }, { status: 404, headers: NO_STORE });
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return fail("invalid", 400);
  }
  const parsed = lookupSchema.safeParse(body);
  if (!parsed.success) {
    // honeypot: answer like a wrong guess
    if (parsed.error.issues.some((i) => i.path[0] === "company")) return fail("failed");
    return fail("invalid", 422);
  }
  // (the e2e test build sends every request from one address, so it skips this limit)
  if (!isTestCatalog() && limited(ip)) return fail("locked", 429);

  const { id, dob, last4 } = parsed.data;

  if (isTestCatalog()) {
    const r = testLookup(id, dob, last4);
    return r.status === "ok" ? reply(r) : fail(r.status);
  }

  const db = createAnonServerClient();
  if (!db) return fail("unavailable", 503);

  const client = createHash("sha256").update(`aie-results:${ip}`).digest("hex").slice(0, 32);
  const { data, error } = await db.rpc("lookup_result", { p_id: id, p_dob: dob, p_last4: last4, p_client: client });
  if (error) {
    console.error("[results] lookup failed:", error.message);
    return fail("unavailable", 503);
  }

  const r = data as { status: string; name?: string; batch?: string | null; scores?: Array<{ date: string; exam?: string | null; subject: string; marks: number; max: number; rank: number | null }> };
  if (r.status === "ok") {
    return reply({
      status: "ok",
      name: r.name ?? "",
      batch: r.batch ?? null,
      scores: (r.scores ?? []).map((s) => ({ ...s, exam: s.exam ?? null, marks: Number(s.marks), max: Number(s.max) })),
    });
  }
  return fail(r.status === "locked" ? "locked" : "failed");
}
