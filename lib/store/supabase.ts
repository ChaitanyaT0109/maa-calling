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
import type { Supabase } from "../supabase/rest";
import {
  buildSnapshot,
  newCall,
  newReply,
  REPLIES_SHOWN,
  type CallRecord,
  type Clip,
  type ReplyRecord,
  type Store,
  type WaitingReply,
} from "./shared";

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

function clipPath(line: string, id: string, type: string): string {
  return `${line}/${id}.${audioExtension(type)}`;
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
}

export class SupabaseStore implements Store {
  constructor(private readonly db: Supabase) {}

  async snapshot(line: string | null, now: Date = new Date(), base?: FamilySnapshot): Promise<FamilySnapshot> {
    if (line === null) return buildSnapshot({ words: [], calls: [], replies: [] }, now, base);
    const [words, calls] = await Promise.all([
      this.db.select<{ record: WordRecord }>(
        "words",
        `select=record&line=${eq(line)}&order=arrived_at.desc&limit=${WORDS_SHOWN}`,
      ),
      this.db.select<CallRow>(
        "calls",
        `select=id,with_id,minutes,at&line=${eq(line)}&order=at.desc&limit=${CALLS_READ}`,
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
        replies: [],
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
    input: { toId: string; text: string; spoken: string; at?: Date },
    voice?: Uint8Array,
  ): Promise<ReplyRecord> {
    const record = newReply(input);
    // The reading goes up first, as a word's clip does.
    if (voice) await this.db.upload(BUCKET, voicePath(line, record.id), voice, "audio/wav");
    await this.db.insert("replies", {
      id: record.id,
      line,
      to_id: record.toId,
      body: record.text,
      spoken: record.spoken,
      at: record.at,
      delivered: record.delivered,
    });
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
        id: row.id,
        toId: row.to_id,
        text: row.body,
        spoken: row.spoken,
        at: row.at,
        delivered: row.delivered,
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
    if (!row) return null;
    return {
      id: row.id,
      toId: row.to_id,
      text: row.body,
      spoken: row.spoken,
      at: row.at,
      delivered: row.delivered,
    };
  }

  async saveReplyVoice(line: string, id: string, voice: Uint8Array): Promise<void> {
    await this.db.upload(BUCKET, voicePath(line, id), voice, "audio/wav");
  }

  async markReplyHeard(line: string | null, id: string): Promise<boolean> {
    if (line === null) return false;
    const [row] = await this.db.select<{ id: string }>(
      "replies",
      `select=id&id=${eq(id)}&line=${eq(line)}&limit=1`,
    );
    if (!row) return false;
    await this.db.update("replies", `id=${eq(id)}&line=${eq(line)}`, { delivered: true });
    return true;
  }
}
