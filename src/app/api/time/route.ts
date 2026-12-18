import { NextResponse } from "next/server";

/**
 * GET /api/time: the server clock, so the entrance countdown stays right even
 * when a phone's clock is off. Never cached.
 */
export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json({ now: Date.now() }, { headers: { "Cache-Control": "no-store" } });
}
