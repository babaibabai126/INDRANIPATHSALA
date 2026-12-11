import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

/**
 * GET /api/keep-alive
 *
 * Lightweight ping endpoint hit by Vercel Cron every 5 days so the Supabase
 * free-tier Postgres database never auto-pauses (it pauses after 7 days of
 * inactivity). Returns the row count of the purchases table to confirm the
 * DB actually responded — useful for monitoring.
 *
 * Also manually callable: visit https://indranipathsala.com/api/keep-alive
 * any time to wake the database if it has been paused.
 */
export async function GET() {
  const started = Date.now();
  try {
    const db = await getDb();
    // A trivial query — just touches the DB so Supabase considers it active.
    const count = await db.purchase.count();
    const elapsedMs = Date.now() - started;
    return NextResponse.json({
      ok: true,
      db: "reachable",
      purchaseCount: count,
      elapsedMs,
      timestamp: new Date().toISOString(),
    });
  } catch (e) {
    const elapsedMs = Date.now() - started;
    console.error("keep-alive error", e);
    return NextResponse.json(
      {
        ok: false,
        db: "unreachable",
        elapsedMs,
        error: e instanceof Error ? e.message : String(e),
        hint:
          "Supabase free-tier database may be paused. Sign in to Supabase dashboard and click 'Restore' on your project, or upgrade to Pro plan to avoid auto-pause.",
        timestamp: new Date().toISOString(),
      },
      { status: 200 } // 200 so cron doesn't keep retrying aggressively
    );
  }
}
