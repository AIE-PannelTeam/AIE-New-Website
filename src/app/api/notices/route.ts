import { NextResponse } from "next/server";
import { getActiveNotices } from "@/lib/data/notices";

/** Public, read-only: the Home board polls this every 60s for new notices. */
export async function GET() {
  try {
    const notices = await getActiveNotices(15);
    return NextResponse.json(
      { notices },
      { headers: { "Cache-Control": "public, max-age=0, s-maxage=15, stale-while-revalidate=45" } },
    );
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "unavailable" }, { status: 503 });
  }
}
