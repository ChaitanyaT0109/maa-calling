/**
 * The organiser's answer to someone who asked to join.
 *
 *   POST  yes or no. On yes the person is added as a reader, and the device
 *         they asked from is let in.
 */
import { sameOrigin, whoIs } from "@/lib/auth/session";
import { may } from "@/lib/auth/who";
import { MOST_PEOPLE, PEER } from "@/lib/family/setup";
import { isUiLang } from "@/lib/i18n";
import { getPeople } from "@/lib/people";

export async function POST(request: Request, context: RouteContext<"/api/asks/[id]">) {
  if (!sameOrigin(request)) return Response.json({ error: "not_allowed" }, { status: 403 });
  const who = await whoIs();
  if (who.kind !== "member" || !may(who, "manage")) {
    return Response.json({ error: "not_allowed" }, { status: 403 });
  }
  const { id } = await context.params;
  let body: { accept?: unknown; kin?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "bad_request" }, { status: 400 });
  }
  const accept = body.accept === true;
  const kin = typeof body.kin === "string" && body.kin in PEER ? (body.kin as keyof typeof PEER) : "other";

  const people = getPeople();
  const asked = await people.joinRequest(id);
  // A request to another family is simply not found.
  if (!asked || asked.familyId !== who.family.id) return Response.json({ error: "unknown_request" }, { status: 404 });
  if (asked.decidedAt !== null) return Response.json({ error: "already_answered" }, { status: 409 });
  if (accept && (await people.members(who.family.id)).length >= MOST_PEOPLE) {
    return Response.json({ error: "family_full" }, { status: 409 });
  }

  // Whoever answers first decides; a second answer changes nothing.
  if (!(await people.decideJoinRequest(id, accept))) {
    return Response.json({ error: "already_answered" }, { status: 409 });
  }
  if (!accept) return Response.json({ accepted: false });

  const waiting = await people.session(asked.tokenHash);
  const member = await people.addMember({
    familyId: who.family.id,
    role: "family",
    name: asked.name,
    lang: asked.lang && isUiLang(asked.lang) ? asked.lang : "en",
    kin: kin === "other" ? undefined : kin,
    gender: PEER[kin],
    accountId: waiting?.accountId ?? null,
  });
  // The device they asked from is let in: its own token becomes its session.
  if (waiting) {
    await people.seatSession(asked.tokenHash, { familyId: who.family.id, memberId: member.id });
  } else {
    await people.createSession({
      tokenHash: asked.tokenHash,
      familyId: who.family.id,
      memberId: member.id,
      accountId: null,
      device: null,
    });
  }
  return Response.json({ accepted: true, member: { id: member.id, name: member.name } });
}
