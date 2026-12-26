/**
 * Something she said she needs, ticked off.
 *
 *   POST  marks it taken care of, or unticks it. Anyone in the family who can
 *         read her words can do it. Nothing is said to her by this: telling
 *         her is the family's own word, sent the usual way.
 */
import { openLineFor, sameOrigin, whoIs } from "@/lib/auth/session";
import { may } from "@/lib/auth/who";
import { familyFor } from "@/lib/family/resolve";
import { getStore } from "@/lib/store";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: "not_allowed" }, { status: 403 });
  let body: { id?: unknown; done?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "bad_request" }, { status: 400 });
  }
  const id = String(body.id ?? "").slice(0, 120);
  if (!/^[A-Za-z0-9-]+$/.test(id)) return Response.json({ error: "unknown_need" }, { status: 404 });

  const who = await whoIs();
  if (!may(who, "act-as-family")) return Response.json({ error: "not_allowed" }, { status: 403 });
  const family = await familyFor(who);
  const now = new Date();
  // One of the sample family's own needs is kept on the visitor's line the first time it is ticked.
  const sample = family.base.pastNeeds?.find((need) => need.id === id);
  const seed = sample
    ? {
        id: sample.id,
        fromId: sample.fromId,
        text: sample.text,
        createdAt: new Date(now.getTime() - sample.daysAgo * 24 * 60 * 60 * 1000).toISOString(),
      }
    : undefined;

  const done = body.done !== false;
  const by = who.kind === "member" ? who.member.id : family.you.id;
  const marked = await getStore().markNeed(await openLineFor(who), id, { done, byId: by, at: now, seed });
  return marked ? Response.json({ id, done }) : Response.json({ error: "unknown_need" }, { status: 404 });
}
