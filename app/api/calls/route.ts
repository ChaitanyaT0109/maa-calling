/**
 * A real call between two people, marked done by the one who made it.
 * This is the only thing the dashboard counts.
 */
import { family } from "@/lib/fixtures/family";
import { getStore } from "@/lib/store";
import { openLine } from "@/lib/store/session";

export async function POST(request: Request) {
  let body: { withId?: unknown; minutes?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "bad_request" }, { status: 400 });
  }
  const withId = String(body.withId ?? "");
  const minutes = Number(body.minutes);
  if (!family.members.some((member) => member.id === withId)) {
    return Response.json({ error: "unknown_member" }, { status: 400 });
  }
  if (!Number.isFinite(minutes) || minutes < 1 || minutes > 600) {
    return Response.json({ error: "bad_minutes" }, { status: 400 });
  }
  const call = await getStore().recordCall(await openLine(), {
    withId,
    minutes: Math.round(minutes),
  });
  return Response.json({ call });
}
