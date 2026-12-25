/**
 * Where each person stands: on their phone, sent a link they have not opened,
 * or not yet invited. Plain logic over what lib/people keeps, so the Family
 * tab can say it in a few words.
 */
import { sessionAlive, type InviteRecord, type SessionRecord } from "../people/shared";

export type Seat =
  /** A device of theirs is in. `since` is when the first one joined. */
  | { state: "joined"; since: string }
  /** A link is out and still good until `until`. */
  | { state: "sent"; until: string }
  /** Their last link ran out, was cancelled, or was used on a device that has since left. */
  | { state: "lapsed" }
  /** No link has been made for them. */
  | { state: "none" };

export function seatOf(
  memberId: string,
  invites: InviteRecord[],
  sessions: SessionRecord[],
  now: Date,
): Seat {
  const devices = sessions.filter((session) => session.memberId === memberId && sessionAlive(session, now));
  if (devices.length > 0) {
    return { state: "joined", since: devices.map((device) => device.createdAt).sort()[0] };
  }
  const theirs = invites
    .filter((invite) => invite.memberId === memberId && invite.kind === "personal")
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const latest = theirs[0];
  if (!latest) return { state: "none" };
  const live = !latest.usedAt && !latest.revokedAt && new Date(latest.expiresAt).getTime() > now.getTime();
  return live ? { state: "sent", until: latest.expiresAt } : { state: "lapsed" };
}
