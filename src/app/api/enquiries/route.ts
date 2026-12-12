import { NextResponse, type NextRequest } from "next/server";
import { isTestCatalog } from "@/lib/data/test-catalog";
import { createAnonServerClient } from "@/lib/supabase/anon-server";
import { CONSENT_VERSION, enquirySchema, indianMobile } from "@/lib/validation/enquiry";

/**
 * POST /api/enquiries: the only public way to add an enquiry.
 * Server-side validation, honeypot, per-IP limit here, per-mobile limit in the
 * database function. Returns { publicId } (AIE-YYYY-NNNN).
 */

// Best-effort per-IP limit (per server instance): 5 requests / 10 minutes.
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_IP = 5;
const hits = new Map<string, number[]>();

function limited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > MAX_PER_IP;
}

const FAIL = "We could not send your request. Please call us.";

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: FAIL }, { status: 400 });
  }

  const parsed = enquirySchema.safeParse(body);
  if (!parsed.success) {
    // Honeypot filled: pretend success so bots learn nothing.
    if (parsed.error.issues.some((i) => i.path[0] === "company")) {
      return NextResponse.json({ publicId: "AIE-0000-0000" }, { status: 200 });
    }
    const fields = Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message]));
    return NextResponse.json({ error: "Please check the form.", fields }, { status: 422 });
  }

  if (limited(ip)) {
    return NextResponse.json({ error: "Too many requests. Please try again in a few minutes, or call us." }, { status: 429 });
  }

  // e2e fixture build only: no database, fixed id.
  if (isTestCatalog()) return NextResponse.json({ publicId: "AIE-TEST-0001" }, { status: 201 });

  const db = createAnonServerClient();
  if (!db) return NextResponse.json({ error: FAIL }, { status: 503 });

  const e = parsed.data;
  const { data, error } = await db.rpc("submit_enquiry", {
    p: {
      name: e.name,
      mobile: e.mobile,
      level: e.level ?? null,
      stream: e.stream ?? null,
      semester: e.semester ?? null,
      interest: e.subjects.map((s) => s.name).join(", ").slice(0, 300) || null,
      subjects: e.subjects,
      timing: e.timing ?? null,
      branch_slug: e.branch ?? null,
      ticket_code: e.ticketCode ?? null,
      channel: e.channel,
      source_page: e.sourcePage ?? "/programs",
      is_minor: e.isMinor,
      guardian_name: e.isMinor ? e.guardianName : null,
      guardian_mobile: e.isMinor ? indianMobile.parse(e.guardianMobile) : null,
      consent_version: CONSENT_VERSION,
    },
  });

  if (error) {
    if (error.message.includes("rate_limited")) {
      return NextResponse.json({ error: "We already have your request. Our team will call you soon." }, { status: 429 });
    }
    console.error("[enquiries] insert failed:", error.message);
    return NextResponse.json({ error: FAIL }, { status: 500 });
  }

  return NextResponse.json({ publicId: String(data) }, { status: 201 });
}
