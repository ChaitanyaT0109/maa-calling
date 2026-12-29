/**
 * Clears out what visitors left on the sample family more than 30 days ago:
 * the words, replies, promises and needs, with their recordings and photos.
 *
 *   POST  ->  { cleared }   how many things went, or { skipped: true }
 *
 * Anyone may call it, because all it can ever do is remove sample data that
 * is already past its time: a family's own line is never looked at (see
 * clearOldSampleData in lib/store). The scheduled check in
 * .github/workflows/keepalive.yml calls it twice a day. It runs at most once
 * an hour on a server, so calling it often does nothing.
 */
import { getStore } from "@/lib/store";
import { SAMPLE_DAYS } from "@/lib/store/shared";

const EVERY_MS = 60 * 60 * 1000;
let lastRun = 0;

export async function POST() {
  const now = Date.now();
  if (now - lastRun < EVERY_MS) return Response.json({ skipped: true });
  lastRun = now;
  try {
    const before = new Date(now - SAMPLE_DAYS * 24 * 60 * 60 * 1000);
    return Response.json(
      { cleared: await getStore().clearOldSampleData(before) },
      { headers: { "cache-control": "no-store" } },
    );
  } catch (error) {
    console.error("The sample clean-up failed:", error instanceof Error ? error.message : error);
    // The next call may try again at once.
    lastRun = 0;
    return Response.json({ error: "not_cleared" }, { status: 500 });
  }
}
