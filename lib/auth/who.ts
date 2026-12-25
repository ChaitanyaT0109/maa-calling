/**
 * Who is asking, and what they may do.
 *
 * Three kinds of visitor reach the app:
 *   - a member of a real family, on a device that opened their invite link
 *     or signed in with Google;
 *   - someone signed in who has not set a family up yet;
 *   - anyone else, who gets the sample family on a private line of their own.
 *
 * This file is plain logic with no cookies in it, so the rules can be tested.
 */
import {
  sessionAlive,
  TOUCH_EVERY_MS,
  type AccountRecord,
  type FamilyRecord,
  type MemberRecord,
  type People,
} from "../people/shared";
import { hashToken, isToken } from "./tokens";

export type Who =
  | { kind: "member"; family: FamilyRecord; member: MemberRecord; sessionHash: string }
  | { kind: "account"; account: AccountRecord; sessionHash: string }
  | { kind: "visitor" };

export const VISITOR: Who = { kind: "visitor" };

/** From the secret a browser sent to the person it stands for. Anything doubtful is a visitor. */
export async function resolveWho(people: People, token: unknown, now: Date = new Date()): Promise<Who> {
  if (!isToken(token)) return VISITOR;
  const sessionHash = hashToken(token);
  const session = await people.session(sessionHash);
  if (!session || !sessionAlive(session, now)) return VISITOR;

  if (now.getTime() - new Date(session.lastSeenAt).getTime() > TOUCH_EVERY_MS) {
    await people.touchSession(sessionHash, now);
  }

  if (session.memberId && session.familyId) {
    const [family, member] = await Promise.all([people.family(session.familyId), people.member(session.memberId)]);
    // A seat in one family is never good for another.
    if (family && member && member.familyId === family.id) {
      return { kind: "member", family, member, sessionHash };
    }
    return VISITOR;
  }
  if (session.accountId) {
    const account = await people.account(session.accountId);
    if (account) return { kind: "account", account, sessionHash };
  }
  return VISITOR;
}

export type Action =
  /** Speak to the operator as an elder. */
  | "leave-word"
  /** Hear what the family sent back. */
  | "hear-replies"
  /** Open the family tabs: words, people, calls. */
  | "read-family"
  /** Send word back, promise a call, mark a call done, tick a need. */
  | "act-as-family"
  /** Add people, make and cancel links, remove devices, delete the family. */
  | "manage"
  /** Set a new family up. */
  | "start-family";

/**
 * The rules. In a real family her device can only speak and listen, and only
 * her device can speak for her; the family tabs are for family; managing is
 * for the organiser. The sample family is open, on a private line, so anyone
 * can stand on both sides of it.
 */
export function may(who: Who, action: Action): boolean {
  if (who.kind === "visitor") return action !== "manage" && action !== "start-family";
  if (who.kind === "account") return action === "start-family";
  const { member } = who;
  switch (action) {
    case "leave-word":
    case "hear-replies":
      return member.role === "elder";
    case "read-family":
    case "act-as-family":
      return member.role === "family";
    case "manage":
      return member.role === "family" && member.organiser;
    case "start-family":
      return false;
  }
}

/** The line a request reads and writes: the family's own, or null for a visitor (who has a sample line). */
export function familyLine(who: Who): string | null {
  return who.kind === "member" ? who.family.id : null;
}
