/**
 * Where the family's words and calls are kept.
 *
 * Today this is a JSON file and a folder of voice clips under .data, which is
 * enough to run and demo on one machine. The screens only ever ask for a
 * snapshot, so a hosted database can replace this file without touching them.
 *
 * What is stored is laid over the sample family in lib/fixtures: new words
 * appear above the sample ones, and each real call recorded here moves the
 * week's count and that person's bond.
 */
import fs from "node:fs/promises";
import path from "node:path";
import type { FamilySnapshot, Word } from "../domain/types";
import { daysApart, receivedLabel } from "../domain/when";
import { family } from "../fixtures/family";
import { audioExtension } from "../audio/kind";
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
}

interface Data {
  words: WordRecord[];
  calls: CallRecord[];
  replies: ReplyRecord[];
}

const EMPTY: Data = { words: [], calls: [], replies: [] };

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
const WEEK_DAYS = 7;

export class FamilyStore {
  /** Writes wait their turn, so two requests never overwrite each other. */
  private queue: Promise<unknown> = Promise.resolve();

  constructor(private readonly dir: string) {}

  private get file(): string {
    return path.join(this.dir, "family.json");
  }

  private async read(): Promise<Data> {
    try {
      const parsed = JSON.parse(await fs.readFile(this.file, "utf8")) as Partial<Data>;
      return {
        words: parsed.words ?? [],
        calls: parsed.calls ?? [],
        replies: parsed.replies ?? [],
      };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return structuredClone(EMPTY);
      throw error;
    }
  }

  private change<T>(edit: (data: Data) => T): Promise<T> {
    const next = this.queue.then(async () => {
      const data = await this.read();
      const result = edit(data);
      await fs.mkdir(this.dir, { recursive: true });
      await fs.writeFile(this.file, JSON.stringify(data, null, 2));
      return result;
    });
    // A failed write must not block every write after it.
    this.queue = next.catch(() => undefined);
    return next;
  }

  /** Everything the family page shows, as of now. */
  async snapshot(now: Date = new Date()): Promise<FamilySnapshot> {
    const data = await this.read();

    const fresh = [...data.words]
      .sort((a, b) => b.arrivedAt.localeCompare(a.arrivedAt))
      .map((record) => toWord(record, now));

    const recent = data.calls.filter(
      (call) => daysApart(new Date(call.at), now) < WEEK_DAYS,
    );

    const bonds = family.bonds.map((bond) => {
      const theirs = data.calls.filter((call) => call.withId === bond.memberId);
      if (theirs.length === 0) return bond;
      const latest = theirs.reduce((a, b) => (a.at > b.at ? a : b));
      return {
        ...bond,
        daysSince: Math.max(0, daysApart(new Date(latest.at), now)),
        callsThisMonth: bond.callsThisMonth + theirs.length,
      };
    });

    return {
      ...family,
      words: [...fresh, ...family.words],
      bonds,
      week: {
        ...family.week,
        realCalls: family.week.realCalls + recent.length,
        minutesTogether:
          family.week.minutesTogether + recent.reduce((sum, call) => sum + call.minutes, 0),
      },
    };
  }

  /** The newest word that came through the pipeline, if any. */
  async latest(): Promise<{ id: string; fromId: string } | null> {
    const { words } = await this.read();
    if (words.length === 0) return null;
    const newest = words.reduce((a, b) => (a.arrivedAt > b.arrivedAt ? a : b));
    return { id: newest.id, fromId: newest.fromId };
  }

  async addWord(record: WordRecord, audio?: Uint8Array): Promise<void> {
    if (audio && record.audioType) {
      const folder = path.join(this.dir, "audio");
      await fs.mkdir(folder, { recursive: true });
      await fs.writeFile(
        path.join(folder, `${record.id}.${audioExtension(record.audioType)}`),
        audio,
      );
    }
    await this.change((data) => {
      data.words.push(record);
    });
  }

  async audio(id: string): Promise<{ data: Buffer; type: string } | null> {
    const { words } = await this.read();
    const record = words.find((word) => word.id === id);
    if (!record?.audioType) return null;
    try {
      const data = await fs.readFile(
        path.join(this.dir, "audio", `${record.id}.${audioExtension(record.audioType)}`),
      );
      return { data, type: record.audioType };
    } catch {
      return null;
    }
  }

  /** A real call between two people: the only thing the dashboard counts. */
  async recordCall(input: { withId: string; minutes: number; at?: Date }): Promise<CallRecord> {
    const at = input.at ?? new Date();
    const record: CallRecord = {
      id: `c-${input.withId}-${at.getTime().toString(36)}`,
      withId: input.withId,
      minutes: input.minutes,
      at: at.toISOString(),
    };
    await this.change((data) => {
      data.calls.push(record);
    });
    return record;
  }

  async addReply(input: { toId: string; text: string; spoken: string; at?: Date }): Promise<ReplyRecord> {
    const at = input.at ?? new Date();
    const record: ReplyRecord = {
      id: `r-${input.toId}-${at.getTime().toString(36)}`,
      toId: input.toId,
      text: input.text,
      spoken: input.spoken,
      at: at.toISOString(),
      delivered: false,
    };
    await this.change((data) => {
      data.replies.push(record);
    });
    return record;
  }
}

let shared: FamilyStore | undefined;

/** One store for the whole server. MAA_DATA_DIR moves it; tests pass their own. */
export function getStore(): FamilyStore {
  shared ??= new FamilyStore(
    process.env.MAA_DATA_DIR ?? path.join(process.cwd(), ".data"),
  );
  return shared;
}
