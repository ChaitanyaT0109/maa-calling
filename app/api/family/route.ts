/**
 * Sets a family up.
 *
 *   POST  who you are and who the operator should listen to. It makes the
 *         family, seats you as its organiser, adds her, and returns the one
 *         link she needs. The link is shown once and never stored.
 *
 *   DELETE  { confirm: true }, from the one who set the family up. Removes
 *         everything kept for it: messages, recordings, papers, replies,
 *         promises, needs, its people, their links, sign-ins and accounts.
 *         It cannot be undone, and it does not reach the copies the AI
 *         provider keeps on its own side (the privacy policy says so).
 */
import { cookies } from "next/headers";
import { endSession, sameOrigin, SESSION_COOKIE, whoIs } from "@/lib/auth/session";
import { hashToken } from "@/lib/auth/tokens";
import { may } from "@/lib/auth/who";
import { newPersonalLink, originOf } from "@/lib/family/invite";
import { KIN, readSetup, YOU_ARE } from "@/lib/family/setup";
import { speechCode } from "@/lib/i18n";
import { getPeople } from "@/lib/people";
import { BudgetError } from "@/lib/sarvam/ledger";
import { getStore } from "@/lib/store";
import { FAMILY_PREFIX } from "@/lib/store/line";
import { inScript } from "@/lib/sarvam/translate";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: "not_allowed" }, { status: 403 });
  const who = await whoIs();
  if (!may(who, "start-family") || who.kind !== "account") {
    return Response.json({ error: who.kind === "member" ? "already_set_up" : "sign_in_first" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "bad_request" }, { status: 400 });
  }
  const read = readSetup(body);
  if (!read.ok) return Response.json({ error: "bad_input", field: read.problem }, { status: 400 });
  const { you, her } = read.input;

  const people = getPeople();
  // Her name in her own script, if the page did not already work it out.
  let nameNative = her.nameNative;
  if (!nameNative && her.lang !== "en") {
    try {
      nameNative = await inScript({ name: her.name, to: speechCode(her.lang), note: "name in her script" });
    } catch (error) {
      if (!(error instanceof BudgetError)) console.error("Could not write her name in her script:", error);
    }
  }

  const family = await people.createFamily({ name: `${you.name}'s family`, createdBy: who.account.id });
  const me = await people.addMember({
    familyId: family.id,
    role: "family",
    organiser: true,
    accountId: who.account.id,
    name: you.name,
    lang: you.reads,
    place: you.place,
    gender: YOU_ARE[you.youAre],
  });
  const elder = await people.addMember({
    familyId: family.id,
    role: "elder",
    name: her.name,
    nameNative: nameNative && nameNative !== her.name ? nameNative : undefined,
    lang: her.lang,
    place: her.place,
    kin: her.kin === "other" ? undefined : her.kin,
    gender: KIN[her.kin],
    phone: her.phone,
  });

  // The device that set the family up now sits in it.
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (token) await people.seatSession(hashToken(token), { familyId: family.id, memberId: me.id });

  const link = await newPersonalLink(people, family.id, elder.id, originOf(request));
  return Response.json({
    elder: { id: elder.id, name: elder.name, nameNative: elder.nameNative ?? null, lang: elder.lang },
    link,
  });
}

export async function DELETE(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: "not_allowed" }, { status: 403 });
  const who = await whoIs();
  if (who.kind !== "member" || !may(who, "manage")) {
    return Response.json({ error: "not_allowed" }, { status: 403 });
  }
  let body: { confirm?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "bad_request" }, { status: 400 });
  }
  if (body.confirm !== true) return Response.json({ error: "confirm_first" }, { status: 400 });

  const line = who.family.id;
  // A family's line always begins this way. Anything else is not a family and is left alone.
  if (!line.startsWith(FAMILY_PREFIX)) return Response.json({ error: "not_allowed" }, { status: 403 });
  try {
    // What the family kept goes first. If that fails, the family is still there to try again from.
    await getStore().purgeLine(line);
    await getPeople().deleteFamily(line);
  } catch (error) {
    console.error("A family could not be deleted:", error instanceof Error ? error.message : error);
    return Response.json({ error: "not_deleted" }, { status: 500 });
  }
  await endSession();
  return Response.json({ deleted: true });
}
