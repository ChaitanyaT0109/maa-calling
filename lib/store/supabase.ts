/**
 * The hosted store: rows in Postgres, voice clips in a private storage
 * bucket. Tables are in supabase/schema.sql.
 *
 * Every read and write names its line, and a clip is handed over only to the
 * line it was left on.
 */
import { audioExtension } from "../audio/kind";
import type { FamilySnapshot } from "../domain/types";
import type { WordRecord } from "../pipeline/wordCard";
import { SupabaseError, type Supabase } from "../supabase/rest";
import { FAMILY_PREFIX, isVisitorLine } from "./line";
import {
  buildSnapshot,
  type CallRecord,
  CLEAR_AT_ONCE,
  type Clip,
  factsIn,
  type NeedRecord,
  newCall,
  newPromise,
  newReply,
  type PromiseRecord,
  REPLIES_KEPT,
  REPLIES_SHOWN,
  type ReplyRecord,
  type Store,
  type WaitingReply,
} from "./shared";
import type { EarlierFact } from "../rules/memory";

const BUCKET = "voice";
/** The family page shows the newest words; older ones stay in the table. */
const WORDS_SHOWN = 20;
const CALLS_READ = 500;
/** How long a link to a clip works. Long enough to listen, short enough not to be passed around. */
const CLIP_LINK_SECONDS = 15 * 60;

interface CallRow {
  id: string;
  with_id: string;
  minutes: number;
  at: string;
}

const eq = (value: string) => `eq.${encodeURIComponent(value)}`;

/** Every table that keeps rows under a line: the table, its line column, and the time a row was made. */
const LINE_TABLES = [
  ["words", "line", "arrived_at"],
  ["calls", "line", "at"],
  ["replies", "line", "at"],
  ["promises", "family_id", "created_at"],
  ["needs", "family_id", "created_at"],
] as const;

/** How many rows one delete names, so the address stays short. */
const DELETE_BATCH = 50;

function clipPath(line: string, id: string, type: string): string {
  return `${line}/${id}.${audioExtension(type)}`;
}

/** The photo of a paper she showed, in the same private bucket, under the line it was shown on. */
function photoPath(line: string, id: string, type: string): string {
  return `${line}/papers/${id}.${type === "image/png" ? "png" : "jpg"}`;
}

/** Bulbul's reading of a reply sits beside the line's other clips. */
function voicePath(line: string, id: string): string {
  return `${line}/replies/${id}.wav`;
}

interface ReplyRow {
  id: string;
  to_id: string;
  body: string;
  spoken: string;
  at: string;
  delivered: boolean;
  /** These two came later (see supabase/schema.sql). A table without them still works. */
  from_id?: string | null;
  heard_at?: string | null;
}

function toReply(row: ReplyRow): ReplyRecord {
  return {
    id: row.id,
    toId: row.to_id,
    text: row.body,
    spoken: row.spoken,
    at: row.at,
    delivered: row.delivered,
    ...(row.from_id ? { fromId: row.from_id } : {}),
    ...(row.heard_at ? { heardAt: row.heard_at } : {}),
  };
}

/** True when the database has not been given a newer column yet. */
function olderTable(error: unknown): boolean {
  return error instanceof SupabaseError && /PGRST204|42703|from_id|heard_at|reply_id/.test(error.message);
}

interface PromiseRow {
  id: string;
  by_member: string;
  to_member: string;
  at: string;
  said: string | null;
  status: string;
  word_id: string | null;
  created_at: string;
  /** Came later (see supabase/schema.sql). A table without it still works. */
  reply_id?: string | null;
}

interface NeedRow {
  id: string;
  from_member: string;
  text: NeedRecord["text"];
  word_id: string | null;
  done_at: string | null;
  done_by: string | null;
  created_at: string;
}

/** How many of her recent words are looked through for facts. */
const FACT_WORDS_READ = 12;

/** How many needs a page reads. */
const NEEDS_READ = 30;

function toNeed(row: NeedRow): NeedRecord {
  return {
    id: row.id,
    fromId: row.from_member,
    text: row.text,
    createdAt: row.created_at,
    ...(row.word_id ? { wordId: row.word_id } : {}),
    ...(row.done_at ? { doneAt: row.done_at, doneBy: row.done_by ?? undefined } : {}),
  };
}

const needRow = (line: string, need: NeedRecord) => ({
  id: need.id,
  family_id: line,
  from_member: need.fromId,
  text: need.text,
  word_id: need.wordId ?? null,
  done_at: need.doneAt ?? null,
  done_by: need.doneBy ?? null,
  created_at: need.createdAt,
});

/** How many promises a page reads. */
const PROMISES_READ = 30;

function toPromise(row: PromiseRow): PromiseRecord {
  return {
    id: row.id,
    byId: row.by_member,
    toId: row.to_member,
    at: row.at,
    createdAt: row.created_at,
    ...(row.said ? { said: row.said } : {}),
    ...(row.word_id ? { wordId: row.word_id } : {}),
    ...(row.reply_id ? { replyId: row.reply_id } : {}),
    ...(row.status === "cancelled" ? { cancelledAt: row.created_at } : {}),
  };
}

export class SupabaseStore implements Store {
  constructor(private readonly db: Supabase) {}

  async snapshot(line: string | null, now: Date = new Date(), base?: FamilySnapshot): Promise<FamilySnapshot> {
    if (line === null) return buildSnapshot({ words: [], calls: [], replies: [] }, now, base);
    const [words, calls, replies, promises, needs] = await Promise.all([
      this.db.select<{ record: WordRecord }>(
        "words",
        `select=record&line=${eq(line)}&order=arrived_at.desc&limit=${WORDS_SHOWN}`,
      ),
      this.db.select<CallRow>(
        "calls",
        `select=id,with_id,minutes,at&line=${eq(line)}&order=at.desc&limit=${CALLS_READ}`,
      ),
      // Every column there is, so a table with or without the newer ones reads the same way.
      this.db.select<ReplyRow>("replies", `select=*&line=${eq(line)}&order=at.desc&limit=${REPLIES_KEPT}`),
      // A promise's family is its line. One that was replaced is left out.
      this.db.select<PromiseRow>(
        "promises",
        `select=*&family_id=${eq(line)}&status=neq.cancelled&order=at.desc&limit=${PROMISES_READ}`,
      ),
      this.db.select<NeedRow>(
        "needs",
        `select=*&family_id=${eq(line)}&order=created_at.desc&limit=${NEEDS_READ}`,
      ),
    ]);
    return buildSnapshot(
      {
        words: words.map((row) => row.record),
        calls: calls.map((row) => ({
          id: row.id,
          withId: row.with_id,
          minutes: row.minutes,
          at: row.at,
        })),
        replies: replies.map(toReply),
        promises: promises.map(toPromise),
        needs: needs.map(toNeed),
      },
      now,
      base,
    );
  }

  async latest(line: string | null): Promise<{ id: string; fromId: string } | null> {
    if (line === null) return null;
    const [row] = await this.db.select<{ id: string; from_id: string }>(
      "words",
      `select=id,from_id&line=${eq(line)}&order=arrived_at.desc&limit=1`,
    );
    return row ? { id: row.id, fromId: row.from_id } : null;
  }

  async wordsSince(line: string, since: Date): Promise<number> {
    const rows = await this.db.select<{ id: string }>(
      "words",
      `select=id&line=${eq(line)}&arrived_at=gte.${encodeURIComponent(since.toISOString())}&limit=100`,
    );
    return rows.length;
  }

  async addWord(line: string, record: WordRecord, audio?: Uint8Array): Promise<void> {
    // The clip goes up first: a card must never point at a voice that is not there.
    if (audio && record.audioType) {
      await this.db.upload(BUCKET, clipPath(line, record.id, record.audioType), audio, record.audioType);
    }
    await this.db.insert("words", {
      id: record.id,
      line,
      from_id: record.fromId,
      arrived_at: record.arrivedAt,
      audio_type: record.audioType ?? null,
      record,
    });
  }

  async audio(line: string | null, id: string): Promise<Clip | null> {
    if (line === null) return null;
    // The word is found only when both its id and its line match.
    const [row] = await this.db.select<{ id: string; audio_type: string | null }>(
      "words",
      `select=id,audio_type&id=${eq(id)}&line=${eq(line)}&limit=1`,
    );
    if (!row?.audio_type) return null;
    const url = await this.db.sign(
      BUCKET,
      clipPath(line, row.id, row.audio_type),
      CLIP_LINK_SECONDS,
    );
    return url ? { type: row.audio_type, url } : null;
  }

  async recordCall(
    line: string,
    input: { withId: string; minutes: number; at?: Date },
  ): Promise<CallRecord> {
    const record = newCall(input);
    await this.db.insert("calls", {
      id: record.id,
      line,
      with_id: record.withId,
      minutes: record.minutes,
      at: record.at,
    });
    return record;
  }

  async addReply(
    line: string,
    input: { toId: string; text: string; spoken: string; fromId?: string; at?: Date },
    voice?: Uint8Array,
  ): Promise<ReplyRecord> {
    const record = newReply(input);
    // The reading goes up first, as a word's clip does.
    if (voice) await this.db.upload(BUCKET, voicePath(line, record.id), voice, "audio/wav");
    const row = {
      id: record.id,
      line,
      to_id: record.toId,
      body: record.text,
      spoken: record.spoken,
      at: record.at,
      delivered: record.delivered,
    };
    if (!record.fromId) {
      await this.db.insert("replies", row);
      return record;
    }
    try {
      await this.db.insert("replies", { ...row, from_id: record.fromId });
    } catch (error) {
      if (!olderTable(error)) throw error;
      // The reply matters more than who is noted as its writer.
      await this.db.insert("replies", row);
    }
    return record;
  }

  async waitingReplies(line: string | null, toId: string): Promise<WaitingReply[]> {
    if (line === null) return [];
    const rows = await this.db.select<ReplyRow>(
      "replies",
      `select=id,to_id,body,spoken,at,delivered&line=${eq(line)}&to_id=${eq(toId)}&delivered=is.false&order=at.asc&limit=${REPLIES_SHOWN}`,
    );
    return Promise.all(
      rows.map(async (row) => ({
        ...toReply(row),
        // A link can be made only for a file that is there.
        hasVoice: (await this.db.sign(BUCKET, voicePath(line, row.id), 60)) !== null,
      })),
    );
  }

  async replyVoice(line: string | null, id: string): Promise<Clip | null> {
    if (line === null) return null;
    // The reply is found only when both its id and its line match.
    const [row] = await this.db.select<{ id: string }>(
      "replies",
      `select=id&id=${eq(id)}&line=${eq(line)}&limit=1`,
    );
    if (!row) return null;
    const url = await this.db.sign(BUCKET, voicePath(line, row.id), CLIP_LINK_SECONDS);
    return url ? { type: "audio/wav", url } : null;
  }

  async findReply(line: string | null, id: string): Promise<ReplyRecord | null> {
    if (line === null) return null;
    const [row] = await this.db.select<ReplyRow>(
      "replies",
      `select=id,to_id,body,spoken,at,delivered&id=${eq(id)}&line=${eq(line)}&limit=1`,
    );
    return row ? toReply(row) : null;
  }

  async saveReplyVoice(line: string, id: string, voice: Uint8Array): Promise<void> {
    await this.db.upload(BUCKET, voicePath(line, id), voice, "audio/wav");
  }

  async addPromise(
    line: string,
    input: { byId: string; toId: string; at: Date; said?: string; wordId?: string; replyId?: string; now?: Date },
  ): Promise<PromiseRecord> {
    const record = newPromise(input);
    // One open slip per person: a promise still to come is replaced by the new one.
    await this.db.update(
      "promises",
      `family_id=${eq(line)}&to_member=${eq(record.toId)}&status=eq.open&at=gt.${encodeURIComponent(record.createdAt)}`,
      { status: "cancelled" },
    );
    const row = {
      id: record.id,
      family_id: line,
      by_member: record.byId,
      to_member: record.toId,
      at: record.at,
      said: record.said ?? null,
      status: "open",
      word_id: record.wordId ?? null,
      created_at: record.createdAt,
    };
    if (!record.replyId) {
      await this.db.insert("promises", row);
      return record;
    }
    try {
      await this.db.insert("promises", { ...row, reply_id: record.replyId });
    } catch (error) {
      if (!olderTable(error)) throw error;
      // The promise matters more than the note of which word told her.
      await this.db.insert("promises", row);
    }
    return record;
  }

  async findWord(line: string, id: string): Promise<WordRecord | null> {
    const [row] = await this.db.select<{ record: WordRecord }>("words", `select=record&id=${eq(id)}&line=${eq(line)}&limit=1`);
    return row?.record ?? null;
  }

  async addPaperPhoto(line: string, id: string, photo: Uint8Array, type: string): Promise<void> {
    await this.db.upload(BUCKET, photoPath(line, id, type), photo, type);
  }

  async paperPhoto(line: string | null, id: string, type: string): Promise<Clip | null> {
    if (line === null) return null;
    // A link is made only for a photo that is there: asking for one that is not answers null.
    const url = await this.db.sign(BUCKET, photoPath(line, id, type), CLIP_LINK_SECONDS);
    return url ? { type, url } : null;
  }

  async rememberedBy(line: string, fromId: string, since: Date): Promise<EarlierFact[]> {
    // Her own words on this line only, and only the part of each that holds what was noted.
    const rows = await this.db.select<{ arrived_at: string; remember: string[] | null }>(
      "words",
      `select=arrived_at,remember:record->remember&line=${eq(line)}&from_id=${eq(fromId)}&arrived_at=gte.${encodeURIComponent(since.toISOString())}&order=arrived_at.desc&limit=${FACT_WORDS_READ}`,
    );
    return factsIn(rows.map((row) => ({ arrivedAt: row.arrived_at, remember: Array.isArray(row.remember) ? row.remember : [] })));
  }

  async addNeeds(line: string, needs: NeedRecord[]): Promise<void> {
    for (const need of needs) await this.db.insert("needs", needRow(line, need));
  }

  async markNeed(
    line: string,
    id: string,
    mark: { done: boolean; byId: string; at?: Date; seed?: NeedRecord },
  ): Promise<boolean> {
    const patch = mark.done
      ? { done_at: (mark.at ?? new Date()).toISOString(), done_by: mark.byId }
      : { done_at: null, done_by: null };
    // Only a need on this line is changed, and what comes back says whether there was one.
    const changed = await this.db.change<NeedRow>("needs", `id=${eq(id)}&family_id=${eq(line)}`, patch);
    if (changed.length > 0) return true;
    if (!mark.seed || mark.seed.id !== id) return false;
    // One of the sample family's, ticked on this line for the first time.
    await this.db.insert("needs", { ...needRow(line, mark.seed), ...patch });
    return true;
  }

  async findPromise(line: string | null, id: string): Promise<PromiseRecord | null> {
    if (line === null) return null;
    const [row] = await this.db.select<PromiseRow>(
      "promises",
      `select=*&id=${eq(id)}&family_id=${eq(line)}&status=neq.cancelled&limit=1`,
    );
    return row ? toPromise(row) : null;
  }

  async heardAmong(line: string | null, ids: string[]): Promise<string[]> {
    // Ids are made here (see newReply) and hold only letters, digits and hyphens; anything else is not asked about.
    const asked = ids.filter((id) => /^[A-Za-z0-9-]{1,80}$/.test(id));
    if (line === null || asked.length === 0) return [];
    const rows = await this.db.select<{ id: string }>(
      "replies",
      `select=id&line=${eq(line)}&id=in.(${asked.join(",")})&delivered=is.true`,
    );
    return rows.map((row) => row.id);
  }

  async markReplyHeard(line: string | null, id: string, at: Date = new Date()): Promise<boolean> {
    if (line === null) return false;
    const [row] = await this.db.select<{ id: string; delivered: boolean }>(
      "replies",
      `select=id,delivered&id=${eq(id)}&line=${eq(line)}&limit=1`,
    );
    if (!row) return false;
    // The first time she hears it is the time that is kept.
    if (row.delivered) return true;
    const which = `id=${eq(id)}&line=${eq(line)}`;
    try {
      await this.db.update("replies", which, { delivered: true, heard_at: at.toISOString() });
    } catch (error) {
      if (!olderTable(error)) throw error;
      await this.db.update("replies", which, { delivered: true });
    }
    return true;
  }

  async purgeLine(line: string): Promise<void> {
    if (line.trim() === "") throw new Error("Refusing to purge without a line.");
    // Files first: if anything fails part way, the rows are still there for a second try to find.
    const folders = [line, `${line}/papers`, `${line}/replies`];
    const files = (await Promise.all(folders.map((folder) => this.db.list(BUCKET, folder)))).flat();
    await this.db.removeFiles(BUCKET, files);
    for (const [table, column] of LINE_TABLES) await this.db.remove(table, `${column}=${eq(line)}`);
  }

  async clearOldSampleData(before: Date, limit: number = CLEAR_AT_ONCE): Promise<number> {
    const cut = encodeURIComponent(before.toISOString());
    // A family's line begins with the prefix, and no row on one is ever asked for here.
    const sample = `not.like.${FAMILY_PREFIX}*`;
    let cleared = 0;
    for (const [table, column, stamp] of LINE_TABLES) {
      const fields = ["id", column === "line" ? "line" : `line:${column}`, ...(table === "words" ? ["audio_type"] : [])];
      const rows = await this.db.select<{ id: string; line: string; audio_type?: string | null }>(
        table,
        `select=${fields.join(",")}&${column}=${sample}&${stamp}=lt.${cut}&order=${stamp}.asc&limit=${limit}`,
      );
      if (rows.length === 0) continue;
      // The question above should never return a family's row. If it ever does, stop before anything is removed.
      const wrong = rows.find((row) => !isVisitorLine(row.line));
      if (wrong) throw new Error(`Clean-up was handed a row that is not on a sample line (${table}).`);

      const files: string[] = [];
      for (const row of rows) {
        if (table === "words") {
          if (row.audio_type) files.push(clipPath(row.line, row.id, row.audio_type));
          files.push(photoPath(row.line, row.id, "image/png"), photoPath(row.line, row.id, "image/jpeg"));
        }
        if (table === "replies") files.push(voicePath(row.line, row.id));
      }
      await this.db.removeFiles(BUCKET, files);
      for (let from = 0; from < rows.length; from += DELETE_BATCH) {
        const ids = rows.slice(from, from + DELETE_BATCH).map((row) => `"${encodeURIComponent(row.id)}"`);
        await this.db.remove(table, `id=in.(${ids.join(",")})&${column}=${sample}`);
      }
      cleared += rows.length;
    }
    return cleared;
  }
}
