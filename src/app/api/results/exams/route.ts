import { NextResponse } from "next/server";
import { getExams } from "@/lib/data/results";
import { ENABLED } from "@/lib/site";

/** Public, read-only: exam names, dates and statuses (never marks). The Results page polls this every 60s. CDN-cacheable. */
export async function GET() {
  if (!ENABLED.results) return NextResponse.json({ error: "not found" }, { status: 404 });
  try {
    return NextResponse.json(await getExams(), {
      headers: { "Cache-Control": "public, max-age=0, s-maxage=30, stale-while-revalidate=60" },
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "unavailable" }, { status: 503 });
  }
}
