/**
 * A promised call as a calendar file, for the one who promised it.
 * Only the family the promise belongs to can ask for it.
 */
import { lineFor, whoIs } from "@/lib/auth/session";
import { may } from "@/lib/auth/who";
import { istMoment } from "@/lib/domain/when";
import { familyFor } from "@/lib/family/resolve";
import { calendarFile } from "@/lib/rules/calendar";
import { slipNo } from "@/lib/rules/slips";
import { getStore } from "@/lib/store";

export async function GET(_request: Request, context: RouteContext<"/api/promises/[id]/calendar">) {
  const { id } = await context.params;
  const who = await whoIs();
  if (!may(who, "read-family")) return new Response("Not found", { status: 404 });
  const family = await familyFor(who);
  const now = new Date();
  // The sample family's own slip is kept as "so many days from today"; any other is in the store.
  const seed = family.base.pastPromises?.find((item) => item.id === id);
  const promise = seed
    ? { id: seed.id, toId: seed.toId, at: istMoment(now, -seed.daysFromNow, seed.time).toISOString() }
    : await getStore().findPromise(await lineFor(who), id);
  if (!promise) return new Response("Not found", { status: 404 });

  const to = family.byId(promise.toId);
  // The calendar entry is in English, like the address book of most phones.
  const name = to?.name.en ?? "home";
  const file = calendarFile({
    id: promise.id,
    at: new Date(promise.at),
    title: `Call ${name}`,
    about: `Promised on Maa Calling. Booking slip No. ${slipNo(promise.id, promise.at)}.`,
    now,
  });
  return new Response(file, {
    headers: {
      "content-type": "text/calendar; charset=utf-8",
      "content-disposition": `attachment; filename="call-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "home"}.ics"`,
      "cache-control": "no-store",
    },
  });
}
