/**
 * Who is in a family, and how each device got in.
 *
 * Like the store for words and calls (lib/store), this has two homes with one
 * shape: local files, and Supabase. Nothing here holds a password, an email
 * or a usable secret: Google's account id, invite links and sessions are kept
 * only as hashes (lib/auth/tokens.ts).
 */
import type { Tone } from "../domain/types";
import type { SpeechLang } from "../i18n/languages";

/** The person who set a family up, proved by Google. */
export interface AccountRecord {
  id: string;
  /** hashGoogleSub() of Google's id for the account. */
  googleSub: string | null;
  /** A first name to greet them by. No email is kept. */
  name: string;
  createdAt: string;
}

export interface FamilyRecord {
  /** Also the family's line: its words, calls and replies carry this. */
  id: string;
  name: string;
  createdBy: string | null;
  createdAt: string;
}

export interface MemberRecord {
  id: string;
  familyId: string;
  /** An elder speaks to the operator. Family reads the cards and calls. */
  role: "elder" | "family";
  /** May add people, cancel links, remove devices and delete the family. */
  organiser: boolean;
  accountId: string | null;
  /** What the family calls them, as typed ("Amma"). */
  name: string;
  /** The same in their own script ("అమ్మ"), when it is known. */
  nameNative?: string;
  /** The language they speak, and read their screen in. */
  lang: SpeechLang;
  place?: string;
  /** How they are related to the organiser, in English ("mother"). */
  kin?: string;
  gender?: "male" | "female";
  /** Only so the Call button can ring them. Optional, and never shown to elders. */
  phone?: string;
  tone: Tone;
  createdAt: string;
}

export type NewMember = Omit<MemberRecord, "id" | "createdAt" | "tone" | "organiser" | "accountId"> &
  Partial<Pick<MemberRecord, "organiser" | "accountId">>;

export interface InviteRecord {
  tokenHash: string;
  familyId: string;
  /** Whose seat this link opens. Null on an "ask to join" link. */
  memberId: string | null;
  kind: "personal" | "group";
  expiresAt: string;
  usedAt: string | null;
  revokedAt: string | null;
  createdAt: string;
}

export interface SessionRecord {
  tokenHash: string;
  /** Null while someone is signed in but has not set a family up yet. */
  familyId: string | null;
  memberId: string | null;
  accountId: string | null;
  /** A few words about the device ("Android phone"), for the organiser's list. */
  device: string | null;
  createdAt: string;
  lastSeenAt: string;
  revokedAt: string | null;
}

/** A personal link works for a week. */
export const INVITE_DAYS = 7;
/** Someone who opened the family's group link and asked to join. */
export interface JoinRequestRecord {
  id: string;
  familyId: string;
  name: string;
  /** The language they chose to read in, where it is kept. */
  lang?: string;
  /**
   * The waiting device's own token, hashed. When the organiser says yes, a
   * session is made under this hash, so that device is in with no second link.
   */
  tokenHash: string;
  createdAt: string;
  decidedAt: string | null;
  accepted: boolean | null;
}

/** How many requests can wait at once. A group link is seen by many people. */
export const MOST_WAITING = 10;

/**
 * A device stays signed in for three months after it was last used. Long,
 * because an elder cannot sign in again: her only way back is a new link.
 */
export const SESSION_DAYS = 90;
/** How often a session's "last used" is written, at most. */
export const TOUCH_EVERY_MS = 60 * 60 * 1000;

const DAY_MS = 24 * 60 * 60 * 1000;
const TONES: Tone[] = ["deep", "marigold", "leaf", "ink"];

export function inviteExpiry(now: Date): string {
  return new Date(now.getTime() + INVITE_DAYS * DAY_MS).toISOString();
}

/** Why a link cannot be used, or null when it can. */
export function inviteProblem(
  invite: Pick<InviteRecord, "expiresAt" | "usedAt" | "revokedAt" | "kind"> | null,
  now: Date,
): "unknown" | "cancelled" | "used" | "expired" | null {
  if (!invite) return "unknown";
  if (invite.revokedAt) return "cancelled";
  // A group link only lets someone ask to join, so it can be opened many times.
  if (invite.kind === "personal" && invite.usedAt) return "used";
  if (new Date(invite.expiresAt).getTime() <= now.getTime()) return "expired";
  return null;
}

/** Whether a session still stands. */
export function sessionAlive(session: Pick<SessionRecord, "lastSeenAt" | "revokedAt"> | null, now: Date): boolean {
  if (!session || session.revokedAt) return false;
  return now.getTime() - new Date(session.lastSeenAt).getTime() < SESSION_DAYS * DAY_MS;
}

/** Avatar colours go round in turn. None is red: red is for the call button. */
export function toneFor(position: number): Tone {
  return TONES[position % TONES.length];
}

export interface People {
  /** `googleSub` is null for someone who started on one device without Google. */
  createAccount(input: { googleSub: string | null; name: string }): Promise<AccountRecord>;
  accountByGoogle(googleSub: string): Promise<AccountRecord | null>;
  account(id: string): Promise<AccountRecord | null>;

  /** `id` is given when a line that already has words becomes a family. */
  createFamily(input: { name: string; createdBy: string | null; id?: string }): Promise<FamilyRecord>;
  family(id: string): Promise<FamilyRecord | null>;
  /**
   * Removes the family, its people, links and signed-in devices, and the
   * accounts those people signed in with, so that nothing about them is kept.
   */
  deleteFamily(id: string): Promise<void>;

  addMember(input: NewMember): Promise<MemberRecord>;
  members(familyId: string): Promise<MemberRecord[]>;
  member(id: string): Promise<MemberRecord | null>;
  /** The seat an account holds, if it has set up or joined a family. */
  memberOfAccount(accountId: string): Promise<MemberRecord | null>;

  createInvite(input: {
    tokenHash: string;
    familyId: string;
    memberId: string | null;
    kind: InviteRecord["kind"];
    now?: Date;
  }): Promise<InviteRecord>;
  invite(tokenHash: string): Promise<InviteRecord | null>;
  /**
   * Takes a personal link, once. Null when it is unknown, used, cancelled or
   * has run out, so two devices can never both get in on one link.
   */
  useInvite(tokenHash: string, now?: Date): Promise<InviteRecord | null>;
  /** Cancels every link not yet used for one person. */
  cancelInvites(familyId: string, memberId: string, now?: Date): Promise<void>;
  invites(familyId: string): Promise<InviteRecord[]>;

  createSession(input: {
    tokenHash: string;
    familyId: string | null;
    memberId: string | null;
    accountId: string | null;
    device?: string | null;
    now?: Date;
  }): Promise<SessionRecord>;
  session(tokenHash: string): Promise<SessionRecord | null>;
  /** Gives a signed-in device its seat, once its owner has set a family up. */
  seatSession(tokenHash: string, seat: { familyId: string; memberId: string }): Promise<void>;
  touchSession(tokenHash: string, now?: Date): Promise<void>;
  endSession(tokenHash: string, now?: Date): Promise<void>;
  /** Changes or clears the number the Call button rings. False when that person is not in that family. */
  setPhone(familyId: string, memberId: string, phone: string | undefined): Promise<boolean>;
  /** Cancels the family's group links that still work. */
  cancelGroupInvites(familyId: string, now?: Date): Promise<void>;
  createJoinRequest(input: {
    familyId: string;
    name: string;
    lang?: string;
    tokenHash: string;
    now?: Date;
  }): Promise<JoinRequestRecord>;
  /** Requests still waiting for an answer, oldest first. */
  joinRequests(familyId: string): Promise<JoinRequestRecord[]>;
  joinRequest(id: string): Promise<JoinRequestRecord | null>;
  joinRequestByToken(tokenHash: string): Promise<JoinRequestRecord | null>;
  /** Records the organiser's answer, once. False when it was already answered. */
  decideJoinRequest(id: string, accepted: boolean, now?: Date): Promise<boolean>;
  /** Signs out every device of one person. */
  endSessionsOf(familyId: string, memberId: string, now?: Date): Promise<void>;
  sessions(familyId: string): Promise<SessionRecord[]>;
}
