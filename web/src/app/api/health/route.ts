// For an uptime monitor (UptimeRobot, Better Stack and the like): 200 while the
// mainnet scanner is alive, 503 when it has been silent for 5 minutes or the
// database can't be read. A dead worker can't send its own alert; this lets an
// outside monitor notice. GET /api/health
import { getScannerHeartbeat } from "@/lib/queries";

/** Longer than the header pill's 90 s, so a slow cycle or a deploy doesn't page anyone. */
const STALE_AFTER_SECONDS = 300;

export async function GET() {
  const headers = { "Cache-Control": "no-store" };
  try {
    const hb = await getScannerHeartbeat("mainnet");
    const ageSeconds = hb ? Math.max(0, Math.round((Date.now() - hb.seenAt.getTime()) / 1000)) : null;
    const ok = ageSeconds !== null && ageSeconds <= STALE_AFTER_SECONDS;
    return Response.json({ ok, scanner: ok ? "alive" : "silent", ageSeconds, tip: hb?.tip ?? null }, { status: ok ? 200 : 503, headers });
  } catch {
    return Response.json({ ok: false, scanner: "unknown", error: "database unreachable" }, { status: 503, headers });
  }
}
