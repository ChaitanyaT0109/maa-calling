/**
 * A fresh link for someone in the family.
 *
 *   POST  { memberId }. Only the organiser may ask. Any earlier unused link
 *         for that person stops working. Their signed-in devices stay
 *         signed in unless { fresh: true } is sent, which signs them out too:
 *         that is what to do when a phone is lost.
 */
import { sameOrigin, whoIs } from "@/lib/auth/session";
import { may } from "@/lib/auth/who";
import { newPersonalLink, originOf } from "@/lib/family/invite";
import { inviteMessage, joinMessage } from "@/lib/i18n/invite";
import { getPeople } from "@/lib/people";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: "not_allowed" }, { status: 403 });
  const who = await whoIs();
  if (who.kind !== "member" || !may(who, "manage")) {
    return Response.json({ error: "not_allowed" }, { status: 403 });
  }
  let body: { memberId?: unknown; fresh?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "bad_request" }, { status: 400 });
  }
  const people = getPeople();
  const member = await people.member(String(body.memberId ?? ""));
  // Someone in another family is simply not found.
  if (!member || member.familyId !== who.family.id) return Response.json({ error: "unknown_member" }, { status: 404 });

  if (body.fresh === true) await people.endSessionsOf(who.family.id, member.id);
  const link = await newPersonalLink(people, who.family.id, member.id, originOf(request));
  return Response.json({
    link,
    member: { id: member.id, name: member.name, lang: member.lang },
    // What to send with it: for an elder in her language, for a reader in theirs.
    message:
      member.role === "elder"
        ? inviteMessage(member.nameNative ?? member.name, member.lang, link)
        : joinMessage(member.name, member.lang, link),
  });
}
