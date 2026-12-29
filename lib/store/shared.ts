/**
 * What both stores have in common: the shapes they keep, and how what is
 * stored on a line is laid over the sample family.
 */
import type { CallEntry, FamilySnapshot, Need, SentReply, Word } from "../domain/types";
import type { Localized } from "../i18n/languages";
import type { EarlierFact } from "../rules/memory";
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

/** The facts a set of her word records noted, each with when she said it. */
export function factsIn(records: { arrivedAt: string; remember?: string[] }[]): EarlierFact[] {
  return records.flatMap((record) =>
    (record.remember ?? [])
      .filter((text): text is string => typeof text === "string")
      .map((text) => ({ text, at: record.arrivedAt })),
  );
}

/** Something an elder said she needs, and whether someone has taken care of it. */
export interface NeedRecord {
  id: string;
  fromId: string;
  text: Localized;
  wordId?: string;
  createdAt: string;
  doneAt?: string;
  doneBy?: string;
}

/** How many needs a page shows. */
export const NEEDS_SHOWN = 8;
/** A need that was taken care of stays on the page this long. */
const DONE_SHOWN_DAYS = 7;

/** The needs a reading found in one word, as records of their own. */
export function needsOf(record: Pick<WordRecord, "id" | "fromId" | "arrivedAt" | "needs">): NeedRecord[] {
  return (record.needs ?? []).map((text, index) => ({
    id: `${record.id}-n${index + 1}`,
    fromId: record.fromId,
    text,
    wordId: record.id,
    createdAt: record.arrivedAt,
  }));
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
  needs?: NeedRecord[];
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
  /** One word on this line, as kept, or null. */
  findWord(line: string, id: string): Promise<WordRecord | null>;
  /** Keeps the photo of a paper under the id its word will have. */
  addPaperPhoto(line: string, id: string, photo: Uint8Array, type: string): Promise<void>;
  /** That photo, for the line it was shown on, or null. */
  paperPhoto(line: string | null, id: string, type: string): Promise<Clip | null>;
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
  /** The facts noted from one elder's messages on this line since a moment, newest first. */
  rememberedBy(line: string, fromId: string, since: Date): Promise<EarlierFact[]>;
  /** Keeps the needs a reading found. Nothing happens for an empty list. */
  addNeeds(line: string, needs: NeedRecord[]): Promise<void>;
  /**
   * Ticks a need as taken care of, or unticks it. `seed` is the need itself,
   * for one of the sample family's that this line has not kept yet. False
   * when the line has no such need.
   */
  markNeed(
    line: string,
    id: string,
    mark: { done: boolean; byId: string; at?: Date; seed?: NeedRecord },
  ): Promise<boolean>;
  /** One promise on this line, or null. */
  findPromise(line: string | null, id: string): Promise<PromiseRecord | null>;
  /** Which of these replies on this line she has heard, for a page that is waiting to say so. */
  heardAmong(line: string | null, ids: string[]): Promise<string[]>;
  /** Marks a reply as heard, and when. False when this line has no such reply. */
  markReplyHeard(line: string | null, id: string, at?: Date): Promise<boolean>;
  /**
   * Removes everything kept on one line: words, calls, replies, promises,
   * needs, and every recording and photograph. Used when a family is deleted.
   */
  purgeLine(line: string): Promise<void>;
  /**
   * Removes what visitors left on sample lines before a moment, with its
   * recordings and photographs, and says how many things went. At most
   * `limit` of each kind in one go. A family's line is never touched.
   */
  clearOldSampleData(before: Date, limit?: number): Promise<number>;
}

/** How long a sample message stays: as long as the browser that left it remembers its line. */
export const SAMPLE_DAYS = 30;

/** How many of each kind one clean-up removes, so a single run stays short. */
export const CLEAR_AT_ONCE = 200;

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
  // Needs: what the line has kept, and the sample family's own where the line has not touched them.
  const kept = data.needs ?? [];
  const sampleNeeds: NeedRecord[] = (base.pastNeeds ?? [])
    .filter((need) => !kept.some((mine) => mine.id === need.id))
    .map((need) => ({
      id: need.id,
      fromId: need.fromId,
      text: need.text,
      createdAt: new Date(now.getTime() - need.daysAgo * 24 * 60 * 60 * 1000).toISOString(),
    }));
  const needs: Need[] = [...kept, ...sampleNeeds]
    .filter((need) => !need.doneAt || daysApart(new Date(need.doneAt), now) < DONE_SHOWN_DAYS)
    .map((need) => ({
      id: need.id,
      fromId: need.fromId,
      text: need.text,
      at: need.createdAt,
      ...(need.wordId ? { wordId: need.wordId } : {}),
      ...(need.doneAt ? { doneAt: need.doneAt, doneBy: need.doneBy } : {}),
    }))
    // Newest word first, and within one word the order she said them. A tick
    // never moves a need, so the list does not jump under a finger.
    .sort((a, b) => b.at.localeCompare(a.at) || a.id.localeCompare(b.id));
  // When there are more than the page shows, what still needs doing is kept first.
  const shown = new Set(
    [...needs.filter((need) => !need.doneAt), ...needs.filter((need) => need.doneAt)]
      .slice(0, NEEDS_SHOWN)
      .map((need) => need.id),
  );
  const frame = { ...base };
  delete frame.pastCalls;
  delete frame.pastPromises;
  delete frame.pastNeeds;
  delete frame.pastFacts;
  return {
    ...frame,
    needs: [...needs.filter((need) => shown.has(need.id)), ...base.needs],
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
