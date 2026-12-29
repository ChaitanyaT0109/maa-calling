/**
 * The store on one machine: a JSON file and a folder of voice clips.
 * Used for local work and tests, and whenever Supabase is not set up.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { audioExtension } from "../audio/kind";
import type { FamilySnapshot } from "../domain/types";
import type { WordRecord } from "../pipeline/wordCard";
import { isVisitorLine } from "./line";
import {
  buildSnapshot,
  type CallRecord,
  CLEAR_AT_ONCE,
  type Clip,
  EMPTY,
  factsIn,
  type FamilyData,
  type NeedRecord,
  newCall,
  newPromise,
  newReply,
  type PromiseRecord,
  REPLIES_SHOWN,
  type ReplyRecord,
  type Store,
  type WaitingReply,
} from "./shared";
import type { EarlierFact } from "../rules/memory";

type Lines = Record<string, FamilyData>;

export class FileStore implements Store {
  /** Writes wait their turn, so two requests never overwrite each other. */
  private queue: Promise<unknown> = Promise.resolve();

  constructor(private readonly dir: string) {}

  private get file(): string {
    return path.join(this.dir, "family.json");
  }

  private async read(): Promise<Lines> {
    try {
      const parsed = JSON.parse(await fs.readFile(this.file, "utf8")) as { lines?: Lines };
      return parsed.lines ?? {};
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return {};
      throw error;
    }
  }

  private async line(line: string | null): Promise<FamilyData> {
    if (line === null) return structuredClone(EMPTY);
    return (await this.read())[line] ?? structuredClone(EMPTY);
  }

  private change<T>(line: string, edit: (data: FamilyData) => T): Promise<T> {
    const next = this.queue.then(async () => {
      const lines = await this.read();
      const data = (lines[line] ??= structuredClone(EMPTY));
      const result = edit(data);
      await fs.mkdir(this.dir, { recursive: true });
      await fs.writeFile(this.file, JSON.stringify({ lines }, null, 2));
      return result;
    });
    // A failed write must not block every write after it.
    this.queue = next.catch(() => undefined);
    return next;
  }

  /** A change to the whole file, for the two jobs that are not about one line's records. */
  private changeAll<T>(edit: (lines: Lines) => T): Promise<T> {
    const next = this.queue.then(async () => {
      const lines = await this.read();
      const result = edit(lines);
      await fs.mkdir(this.dir, { recursive: true });
      await fs.writeFile(this.file, JSON.stringify({ lines }, null, 2));
      return result;
    });
    this.queue = next.catch(() => undefined);
    return next;
  }

  private clip(line: string, record: Pick<WordRecord, "id" | "audioType">): string {
    return path.join(this.dir, "audio", line, `${record.id}.${audioExtension(record.audioType ?? "")}`);
  }

  async snapshot(line: string | null, now: Date = new Date(), base?: FamilySnapshot): Promise<FamilySnapshot> {
    return buildSnapshot(await this.line(line), now, base);
  }

  async latest(line: string | null): Promise<{ id: string; fromId: string } | null> {
    const { words } = await this.line(line);
    if (words.length === 0) return null;
    const newest = words.reduce((a, b) => (a.arrivedAt > b.arrivedAt ? a : b));
    return { id: newest.id, fromId: newest.fromId };
  }

  async wordsSince(line: string, since: Date): Promise<number> {
    const { words } = await this.line(line);
    const from = since.toISOString();
    return words.filter((word) => word.arrivedAt >= from).length;
  }

  async addWord(line: string, record: WordRecord, audio?: Uint8Array): Promise<void> {
    if (audio && record.audioType) {
      const file = this.clip(line, record);
      await fs.mkdir(path.dirname(file), { recursive: true });
      await fs.writeFile(file, audio);
    }
    await this.change(line, (data) => {
      data.words.push(record);
    });
  }

  async audio(line: string | null, id: string): Promise<Clip | null> {
    if (line === null) return null;
    const record = (await this.line(line)).words.find((word) => word.id === id);
    if (!record?.audioType) return null;
    try {
      return { data: await fs.readFile(this.clip(line, record)), type: record.audioType };
    } catch {
      return null;
    }
  }

  async recordCall(
    line: string,
    input: { withId: string; minutes: number; at?: Date },
  ): Promise<CallRecord> {
    const record = newCall(input);
    await this.change(line, (data) => {
      data.calls.push(record);
    });
    return record;
  }

  private voice(line: string, id: string): string {
    return path.join(this.dir, "audio", line, "replies", `${id}.wav`);
  }

  async addReply(
    line: string,
    input: { toId: string; text: string; spoken: string; fromId?: string; at?: Date },
    voice?: Uint8Array,
  ): Promise<ReplyRecord> {
    const record = newReply(input);
    if (voice) {
      const file = this.voice(line, record.id);
      await fs.mkdir(path.dirname(file), { recursive: true });
      await fs.writeFile(file, voice);
    }
    await this.change(line, (data) => {
      data.replies.push(record);
    });
    return record;
  }

  async waitingReplies(line: string | null, toId: string): Promise<WaitingReply[]> {
    if (line === null) return [];
    const waiting = (await this.line(line)).replies
      .filter((reply) => reply.toId === toId && !reply.delivered)
      .sort((a, b) => a.at.localeCompare(b.at))
      .slice(0, REPLIES_SHOWN);
    return Promise.all(
      waiting.map(async (reply) => ({
        ...reply,
        hasVoice: await fs.access(this.voice(line, reply.id)).then(
          () => true,
          () => false,
        ),
      })),
    );
  }

  async replyVoice(line: string | null, id: string): Promise<Clip | null> {
    if (line === null) return null;
    if (!(await this.line(line)).replies.some((reply) => reply.id === id)) return null;
    try {
      return { data: await fs.readFile(this.voice(line, id)), type: "audio/wav" };
    } catch {
      return null;
    }
  }

  async findReply(line: string | null, id: string): Promise<ReplyRecord | null> {
    if (line === null) return null;
    return (await this.line(line)).replies.find((reply) => reply.id === id) ?? null;
  }

  async saveReplyVoice(line: string, id: string, voice: Uint8Array): Promise<void> {
    const file = this.voice(line, id);
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, voice);
  }

  async addPromise(
    line: string,
    input: { byId: string; toId: string; at: Date; said?: string; wordId?: string; replyId?: string; now?: Date },
  ): Promise<PromiseRecord> {
    const record = newPromise(input);
    await this.change(line, (data) => {
      const kept = (data.promises ??= []);
      // One open slip per person: a promise still to come is replaced by the new one.
      for (const earlier of kept) {
        if (earlier.toId === record.toId && !earlier.cancelledAt && earlier.at > record.createdAt) {
          earlier.cancelledAt = record.createdAt;
        }
      }
      kept.push(record);
    });
    return record;
  }

  async findWord(line: string, id: string): Promise<WordRecord | null> {
    return (await this.line(line)).words.find((word) => word.id === id) ?? null;
  }

  private photo(line: string, id: string, type: string): string {
    return path.join(this.dir, "papers", line, `${id}.${type === "image/png" ? "png" : "jpg"}`);
  }

  async addPaperPhoto(line: string, id: string, photo: Uint8Array, type: string): Promise<void> {
    const file = this.photo(line, id, type);
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, photo);
  }

  async paperPhoto(line: string | null, id: string, type: string): Promise<Clip | null> {
    if (line === null) return null;
    try {
      return { data: await fs.readFile(this.photo(line, id, type)), type };
    } catch {
      return null;
    }
  }

  async rememberedBy(line: string, fromId: string, since: Date): Promise<EarlierFact[]> {
    const { words } = await this.line(line);
    const from = since.toISOString();
    return factsIn(
      words
        .filter((word) => word.fromId === fromId && word.arrivedAt >= from)
        .sort((a, b) => b.arrivedAt.localeCompare(a.arrivedAt)),
    );
  }

  async addNeeds(line: string, needs: NeedRecord[]): Promise<void> {
    if (needs.length === 0) return;
    await this.change(line, (data) => {
      (data.needs ??= []).push(...needs);
    });
  }

  markNeed(
    line: string,
    id: string,
    mark: { done: boolean; byId: string; at?: Date; seed?: NeedRecord },
  ): Promise<boolean> {
    return this.change(line, (data) => {
      const kept = (data.needs ??= []);
      let need = kept.find((item) => item.id === id);
      if (!need && mark.seed && mark.seed.id === id) {
        need = { ...mark.seed };
        kept.push(need);
      }
      if (!need) return false;
      if (mark.done) {
        need.doneAt = (mark.at ?? new Date()).toISOString();
        need.doneBy = mark.byId;
      } else {
        delete need.doneAt;
        delete need.doneBy;
      }
      return true;
    });
  }

  async findPromise(line: string | null, id: string): Promise<PromiseRecord | null> {
    if (line === null) return null;
    const found = ((await this.line(line)).promises ?? []).find((promise) => promise.id === id);
    return found && !found.cancelledAt ? found : null;
  }

  async heardAmong(line: string | null, ids: string[]): Promise<string[]> {
    if (line === null || ids.length === 0) return [];
    return (await this.line(line)).replies
      .filter((reply) => reply.delivered && ids.includes(reply.id))
      .map((reply) => reply.id);
  }

  async markReplyHeard(line: string | null, id: string, at: Date = new Date()): Promise<boolean> {
    if (line === null) return false;
    return this.change(line, (data) => {
      const reply = data.replies.find((item) => item.id === id);
      if (!reply) return false;
      // The first time she hears it is the time that is kept.
      if (!reply.delivered) reply.heardAt = at.toISOString();
      reply.delivered = true;
      return true;
    });
  }

  async purgeLine(line: string): Promise<void> {
    if (line.trim() === "") throw new Error("Refusing to purge without a line.");
    await fs.rm(path.join(this.dir, "audio", line), { recursive: true, force: true });
    await fs.rm(path.join(this.dir, "papers", line), { recursive: true, force: true });
    await this.changeAll((lines) => {
      delete lines[line];
    });
  }

  async clearOldSampleData(before: Date, limit: number = CLEAR_AT_ONCE): Promise<number> {
    const cut = before.toISOString();
    const files: string[] = [];
    const cleared = await this.changeAll((lines) => {
      let count = 0;
      for (const [line, data] of Object.entries(lines)) {
        // A family's line is never looked at, however old what it holds.
        if (!isVisitorLine(line)) continue;
        const old = <T>(items: T[], at: (item: T) => string, gone?: (item: T) => void): T[] =>
          items.filter((item) => {
            if (at(item) >= cut || count >= limit * 5) return true;
            count += 1;
            gone?.(item);
            return false;
          });
        data.words = old(data.words, (word) => word.arrivedAt, (word) => {
          if (word.audioType) files.push(this.clip(line, word));
          files.push(this.photo(line, word.id, "image/png"), this.photo(line, word.id, "image/jpeg"));
        });
        data.calls = old(data.calls, (call) => call.at);
        data.replies = old(data.replies, (reply) => reply.at, (reply) => files.push(this.voice(line, reply.id)));
        if (data.promises) data.promises = old(data.promises, (promise) => promise.createdAt);
        if (data.needs) data.needs = old(data.needs, (need) => need.createdAt);
      }
      return count;
    });
    await Promise.all(files.map((file) => fs.rm(file, { force: true })));
    return cleared;
  }
}
