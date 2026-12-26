/**
 * Making the link a person opens to join their family.
 */
import { hashToken, newToken } from "../auth/tokens";
import type { People } from "../people/shared";

/**
 * A new personal link for one person. Any earlier link of theirs that was
 * not used stops working, so only the newest one sent is ever live.
 * The token is returned once, to be shown to the organiser; only its hash is kept.
 */
export async function newPersonalLink(people: People, familyId: string, memberId: string, origin: string): Promise<string> {
  await people.cancelInvites(familyId, memberId);
  const token = newToken();
  await people.createInvite({ tokenHash: hashToken(token), familyId, memberId, kind: "personal" });
  return `${origin.replace(/\/+$/, "")}/join/${token}`;
}

/**
 * A link for the family's group chat. Whoever opens it can only ask to join;
 * the organiser answers each request. A newer group link cancels the one
 * before it, so a link that got out can be taken back by making another.
 */
export async function newGroupLink(people: People, familyId: string, origin: string): Promise<string> {
  await people.cancelGroupInvites(familyId);
  const token = newToken();
  await people.createInvite({ tokenHash: hashToken(token), familyId, memberId: null, kind: "group" });
  return `${origin.replace(/\/+$/, "")}/join/${token}`;
}

/** The site's own address, as links sent to people should carry it. */
export function originOf(request: Request): string {
  const asked = new URL(request.url);
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? asked.host;
  const local = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host);
  return `${local ? "http" : "https"}://${host}`;
}
