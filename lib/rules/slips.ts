/**
 * Booking slips.
 *
 * A promise to call is written on a slip, the way a trunk call once was. The
 * slip is never marked by hand: whether it is still open, due, kept or missed
 * is worked out here from the time on it and from the real calls the family
 * has counted. Plain logic, so every case can be tested.
 */
import type { Slip, SlipStatus } from "../domain/types";

export const SLIP_RULES = {
  /** A call counted up to this long before the time on the slip still keeps it. */
  earlyMinutes: 3 * 60,
  /** And up to this long after. Past that with no call, the slip was missed. */
  lateMinutes: 12 * 60,
  /** From this long before, the slip says it is time. */
  dueMinutes: 30,
  /** How many slips a page shows. */
  shown: 9,
} as const;

export interface PromiseLike {
  id: string;
  byId: string;
  toId: string;
  /** ISO time of the promised call. */
  at: string;
  replyId?: string;
  createdAt?: string;
}

export interface CountedCall {
  id: string;
  withId: string;
  minutes: number;
  at: string;
}

const MINUTE_MS = 60_000;

/** The number printed on a slip: the year, then four digits that stay the same for the same promise. */
export function slipNo(id: string, at: string): string {
  let sum = 0;
  for (const char of id) sum = (sum * 31 + char.charCodeAt(0)) % 10_000;
  return `${at.slice(2, 4)}-${String(sum).padStart(4, "0")}`;
}

/**
 * Every promise as a slip, with where it stands now.
 *
 * One call keeps one promise. When two calls could keep the same promise the
 * one nearest its time does, and the other is left for another slip.
 */
export function toSlips(promises: PromiseLike[], calls: CountedCall[], now: Date): Slip[] {
  const used = new Set<string>();
  const inOrder = [...promises].sort((a, b) => a.at.localeCompare(b.at));
  const slips = inOrder.map((promise): Slip => {
    const at = new Date(promise.at).getTime();
    const from = at - SLIP_RULES.earlyMinutes * MINUTE_MS;
    const until = at + SLIP_RULES.lateMinutes * MINUTE_MS;
    const call = calls
      .filter((item) => {
        const when = new Date(item.at).getTime();
        return item.withId === promise.toId && !used.has(item.id) && when >= from && when <= until;
      })
      .sort((a, b) => Math.abs(new Date(a.at).getTime() - at) - Math.abs(new Date(b.at).getTime() - at))[0];
    if (call) used.add(call.id);

    const status: SlipStatus = call
      ? "kept"
      : now.getTime() > until
        ? "missed"
        : now.getTime() >= at - SLIP_RULES.dueMinutes * MINUTE_MS
          ? "due"
          : "open";
    return {
      id: promise.id,
      no: slipNo(promise.id, promise.at),
      byId: promise.byId,
      toId: promise.toId,
      at: promise.at,
      status,
      ...(promise.replyId ? { replyId: promise.replyId } : {}),
      ...(promise.createdAt ? { madeAt: promise.createdAt } : {}),
      ...(call ? { kept: { callId: call.id, at: call.at, minutes: call.minutes } } : {}),
    };
  });

  // What needs doing comes first, soonest first; then what is settled, newest first.
  const waiting = slips.filter((slip) => slip.status === "due" || slip.status === "open");
  const settled = slips.filter((slip) => slip.status === "kept" || slip.status === "missed").reverse();
  return [...waiting, ...settled];
}

/** How many promises in a row have been kept, counting back from the newest one that is settled. */
export function keptInARow(slips: Slip[]): number {
  const settled = slips
    .filter((slip) => slip.status === "kept" || slip.status === "missed")
    .sort((a, b) => b.at.localeCompare(a.at));
  let run = 0;
  for (const slip of settled) {
    if (slip.status !== "kept") break;
    run += 1;
  }
  return run;
}
