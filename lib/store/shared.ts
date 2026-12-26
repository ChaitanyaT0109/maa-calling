/**
 * What both stores have in common: the shapes they keep, and how what is
 * stored on a line is laid over the sample family.
 */
import type { CallEntry, FamilySnapshot, SentReply, Word } from "../domain/types";
import { daysApart, istMoment, receivedLabel } from "../domain/when";
import { keptInARow, SLIP_RULES, toSlips } from "../rules/slips";
import { family } from "../fixtures/family";
import type { WordRecord } from "../pipeline/wordCard";

export interface CallRecord {
  id: string;
  withId: string;
  minutes: number;
  at: string;
}

export interface ReplyRecord {
  id: string;
  toId: string;
  /** What the family member wrote. */
  text: string;
  /** The same in the elder's language, as the operator will read it. */
  spoken: string;
  at: string;
  delivered: boolean;
  /** Who in the family wrote it. Older replies have none. */
  fromId?: string;
  /** When she pressed Listen. Older replies, and tables without the column, have none. */
  heardAt?: string;
}

/** A call someone promised an elder. Whether it was kept is worked out from the calls, not stored. */
export interface PromiseRecord {
  id: string;
  byId: string;
  toId: string;
  /** ISO time of the promised call. */
  at: string;
  createdAt: string;
  /** What she was told, in her language. */
  said?: string;
  /** The word from her that it answers, and the word that told her. */
  wordId?: string;
  replyId?: string;
  /** Set when a newer promise to the same person replaced it. */
  cancelledAt?: string;
}

/** A reply waiting for an elder, with whether Bulbul's reading of it is kept. */
export type WaitingReply = ReplyRecord & { hasVoice: boolean };

/** A voice clip: its bytes, or a short-lived link the browser can fetch it from. */
export type Clip = { type: string; data: Uint8Array } | { type: string; url: string };

/** Everything kept for one line. */
export interface FamilyData {
  words: WordRecord[];
  calls: CallRecord[];
  replies: ReplyRecord[];
  /** Lines kept before promises existed have none. */
  promises?: PromiseRecord[];
}

export interface Store {
  /**
   * Everything the family page shows, as of now. What is stored on the line
   * is laid over `base`: the sample family unless a real family's own frame
   * is given. A null line is the base alone.
   */
  snapshot(line: string | null, now?: Date, base?: FamilySnapshot): Promise<FamilySnapshot>;
  /** The newest word that came through the pipeline on this line, if any. */
  latest(line: string | null): Promise<{ id: string; fromId: string } | null>;
  /** How many words this line has left since a moment, to slow down a runaway sender. */
  wordsSince(line: string, since: Date): Promise<number>;
  addWord(line: string, record: WordRecord, audio?: Uint8Array): Promise<void>;
  /** A word's voice clip, only for the line it was left on. */
  audio(line: string | null, id: string): Promise<Clip | null>;
  /** A real call between two people: the only thing the dashboard counts. */
  recordCall(line: string, input: { withId: string; minutes: number; at?: Date }): Promise<CallRecord>;
  /** Keeps a reply and, when there is one, Bulbul's reading of it (a WAV clip). */
  addReply(
    line: string,
    input: { toId: string; text: string; spoken: string; fromId?: string; at?: Date },
    voice?: Uint8Array,
  ): Promise<ReplyRecord>;
  /** Replies an elder has not heard yet on this line, oldest first. */
  waitingReplies(line: string | null, toId: string): Promise<WaitingReply[]>;
  /** The spoken reading of a reply, only for the line it was sent on. */
  replyVoice(line: string | null, id: string): Promise<Clip | null>;
  /** One reply on this line, or null. */
  findReply(line: string | null, id: string): Promise<ReplyRecord | null>;
  /** Keeps a reading for a reply that had none, so the next listen is instant. */
  saveReplyVoice(line: string, id: string, voice: Uint8Array): Promise<void>;
  /**
   * Keeps a promise to call. A promise to the same person that has not come
   * due yet is replaced by it, so there is one open slip per person.
   */
  addPromise(
    line: string,
    input: { byId: string; toId: string; at: Date; said?: string; wordId?: string; replyId?: string; now?: Date },
  ): Promise<PromiseRecord>;
  /** One promise on this line, or null. */
  findPromise(line: string | null, id: string): Promise<PromiseRecord | null>;
  /** Which of these replies on this line she has heard, for a page that is waiting to say so. */
  heardAmong(line: string | null, ids: string[]): Promise<string[]>;
  /** Marks a reply as heard, and when. False when this line has no such reply. */
  markReplyHeard(line: string | null, id: string, at?: Date): Promise<boolean>;
}

/** How many unheard replies an elder's screen shows at once. */
export const REPLIES_SHOWN = 3;
/** How many of the family's own replies their pages show. */
export const REPLIES_KEPT = 5;
/** How many calls the Calls tab lists. */
export const CALLS_LISTED = 12;

const WEEK_DAYS = 7;
export const EMPTY: FamilyData = { words: [], calls: [], replies: [] };

/** Time and a few random characters: sortable, and not guessable from outside. */
function stamp(at: Date): string {
  return `${at.getTime().toString(36)}-${crypto.randomUUID().slice(0, 6)}`;
}

export function newCall(input: { withId: string; minutes: number; at?: Date }): CallRecord {
  const at = input.at ?? new Date();
  return {
    id: `c-${input.withId}-${stamp(at)}`,
    withId: input.withId,
    minutes: input.minutes,
    at: at.toISOString(),
  };
}

export function newPromise(input: {
  byId: string;
  toId: string;
  at: Date;
  said?: string;
  wordId?: string;
  replyId?: string;
  now?: Date;
}): PromiseRecord {
  const now = input.now ?? new Date();
  return {
    id: `p-${input.toId}-${stamp(now)}`,
    byId: input.byId,
    toId: input.toId,
    at: input.at.toISOString(),
    createdAt: now.toISOString(),
    ...(input.said ? { said: input.said } : {}),
    ...(input.wordId ? { wordId: input.wordId } : {}),
    ...(input.replyId ? { replyId: input.replyId } : {}),
  };
}

export function newReply(input: {
  toId: string;
  text: string;
  spoken: string;
  fromId?: string;
  at?: Date;
}): ReplyRecord {
  const at = input.at ?? new Date();
  return {
    id: `r-${input.toId}-${stamp(at)}`,
    toId: input.toId,
    text: input.text,
    spoken: input.spoken,
    at: at.toISOString(),
    delivered: false,
    ...(input.fromId ? { fromId: input.fromId } : {}),
  };
}

/** A stored reply as the family's pages read it. */
export function toSentReply(record: ReplyRecord): SentReply {
  return {
    id: record.id,
    toId: record.toId,
    text: record.text,
    spoken: record.spoken,
    at: record.at,
    heard: record.delivered,
    ...(record.fromId ? { fromId: record.fromId } : {}),
    ...(record.heardAt ? { heardAt: record.heardAt } : {}),
  };
}

/** A stored record as a screen reads it: worded for now, without the notes kept for later. */
function toWord(record: WordRecord, now: Date): Word {
  const word: Word & Partial<Pick<WordRecord, "audioType" | "remember" | "timings">> = {
    ...record,
    received: receivedLabel(new Date(record.arrivedAt), now),
    audioUrl: record.audioType ? `/api/words/${record.id}/audio` : undefined,
  };
  delete word.audioType;
  delete word.remember;
  delete word.timings;
  return word;
}

/** What is stored on a line, laid over the sample family. */
export function buildSnapshot(data: FamilyData, now: Date, base: FamilySnapshot = family): FamilySnapshot {
  const fresh = [...data.words]
    .sort((a, b) => b.arrivedAt.localeCompare(a.arrivedAt))
    .map((record) => toWord(record, now));

  const recent = data.calls.filter((call) => daysApart(new Date(call.at), now) < WEEK_DAYS);

  const bonds = base.bonds.map((bond) => {
    const theirs = data.calls.filter((call) => call.withId === bond.memberId);
    if (theirs.length === 0) return bond;
    const latest = theirs.reduce((a, b) => (a.at > b.at ? a : b));
    return {
      ...bond,
      daysSince: Math.max(0, daysApart(new Date(latest.at), now)),
      callsThisMonth: bond.callsThisMonth + theirs.length,
    };
  });

  const newestFirst = <T extends { at: string }>(items: T[]) => [...items].sort((a, b) => b.at.localeCompare(a.at));
  const own: CallEntry[] = newestFirst(data.calls).map(({ id, withId, minutes, at }) => ({ id, withId, minutes, at }));
  // The sample family's calls are kept as days ago, and become moments here.
  const seeded: CallEntry[] = (base.pastCalls ?? []).map((call) => ({
    id: call.id,
    withId: call.withId,
    minutes: call.minutes,
    at: istMoment(now, call.daysAgo, call.time).toISOString(),
  }));
  // Promises, each with where it stands against the calls that were counted.
  const promised = [
    ...(data.promises ?? [])
      .filter((promise) => !promise.cancelledAt)
      // Where the table has no place for it, the word that told her is found by what it said.
      .map((promise) =>
        promise.replyId || !promise.said
          ? promise
          : {
              ...promise,
              replyId: data.replies.find((reply) => reply.toId === promise.toId && reply.spoken === promise.said)?.id,
            },
      ),
    ...(base.pastPromises ?? []).map((promise) => ({
      id: promise.id,
      byId: promise.byId,
      toId: promise.toId,
      at: istMoment(now, -promise.daysFromNow, promise.time).toISOString(),
    })),
  ];
  const allSlips = toSlips(promised, [...own, ...seeded], now);
  const frame = { ...base };
  delete frame.pastCalls;
  delete frame.pastPromises;
  return {
    ...frame,
    slips: [...allSlips, ...base.slips].slice(0, SLIP_RULES.shown),
    keptInARow: keptInARow(allSlips),
    words: [...fresh, ...base.words],
    bonds,
    calls: [...own, ...seeded, ...base.calls].slice(0, CALLS_LISTED),
    replies: [...newestFirst(data.replies).slice(0, REPLIES_KEPT).map(toSentReply), ...base.replies],
    week: {
      ...base.week,
      realCalls: base.week.realCalls + recent.length,
      minutesTogether:
        base.week.minutesTogether + recent.reduce((sum, call) => sum + call.minutes, 0),
    },
  };
}
