/**
 * Adds someone to a family that is already set up.
 *
 *   POST  another elder (Nanna, Ammamma) or another reader (a sister, a
 *         brother). Only the organiser can. It returns that person's own
 *         link, shown once and never stored.
 */
import { sameOrigin, whoIs } from "@/lib/auth/session";
import { may } from "@/lib/auth/who";
import { newPersonalLink, originOf } from "@/lib/family/invite";
import { MOST_PEOPLE, readPerson } from "@/lib/family/setup";
import { speechCode } from "@/lib/i18n";
import { inviteMessage, joinMessage } from "@/lib/i18n/invite";
import { getPeople } from "@/lib/people";
import { BudgetError } from "@/lib/sarvam/ledger";
import { inScript } from "@/lib/sarvam/translate";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: "not_allowed" }, { status: 403 });
  const who = await whoIs();
  if (who.kind !== "member" || !may(who, "manage")) {
    return Response.json({ error: "not_allowed" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "bad_request" }, { status: 400 });
  }
  const read = readPerson(body);
  if (!read.ok) return Response.json({ error: "bad_input", field: read.problem }, { status: 400 });
  const person = read.input;

  const people = getPeople();
  if ((await people.members(who.family.id)).length >= MOST_PEOPLE) {
    return Response.json({ error: "family_full" }, { status: 409 });
  }

  // An elder's name is shown to her in her own script.
  let nameNative = person.nameNative;
  if (person.role === "elder" && !nameNative && person.lang !== "en") {
    try {
      nameNative = await inScript({ name: person.name, to: speechCode(person.lang), note: "name in their script" });
    } catch (error) {
      if (!(error instanceof BudgetError)) console.error("Could not write the name in their script:", error);
    }
  }

  const member = await people.addMember({
    familyId: who.family.id,
    role: person.role,
    name: person.name,
    nameNative: nameNative && nameNative !== person.name ? nameNative : undefined,
    lang: person.lang,
    place: person.place,
    kin: person.kin,
    gender: person.gender,
    phone: person.phone,
  });
  const link = await newPersonalLink(people, who.family.id, member.id, originOf(request));
  const calledAs = member.nameNative ?? member.name;
  return Response.json({
    member: { id: member.id, name: member.name, nameNative: member.nameNative ?? null, lang: member.lang, role: member.role },
    link,
    message: member.role === "elder" ? inviteMessage(calledAs, member.lang, link) : joinMessage(member.name, member.lang, link),
  });
}
