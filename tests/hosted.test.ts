/**
 * The hosted pieces, checked against a stand-in for Supabase: what the app
 * asks for, and that a line only ever reaches its own rows and clips.
 */
import { describe, expect, it } from "vitest";
import { BudgetError } from "../lib/sarvam/ledger";
import { SupabaseMeter } from "../lib/sarvam/meter";
import { isLine, newLine } from "../lib/store/line";
import { SupabaseStore } from "../lib/store/supabase";
import { Supabase } from "../lib/supabase/rest";
import { serveClip } from "../lib/audio/range";
import type { WordRecord } from "../lib/pipeline/wordCard";

interface Seen {
  method: string;
  path: string;
  headers: Record<string, string>;
  body?: unknown;
}

/** A fetch that records what was asked and answers from a table of replies. */
function standIn(answer: (seen: Seen) => { status?: number; json?: unknown }) {
  const seen: Seen[] = [];
  const send = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input));
    const body = init?.body;
    const entry: Seen = {
      method: init?.method ?? "GET",
      path: url.pathname + decodeURIComponent(url.search),
      headers: (init?.headers ?? {}) as Record<string, string>,
      body: typeof body === "string" ? JSON.parse(body) : body,
    };
    seen.push(entry);
    const reply = answer(entry);
    return new Response(reply.json === undefined ? null : JSON.stringify(reply.json), {
      status: reply.status ?? 200,
    });
  }) as typeof fetch;
  return { seen, db: new Supabase({ url: "https://example.supabase.co", key: "test-key" }, send) };
}

const NOW = new Date("2026-12-25T04:30:00Z");
const limits = { startBalance: 1076, floor: 500, dailyCap: 40 };

const record = {
  id: "w-amma-1",
  fromId: "amma",
  arrivedAt: NOW.toISOString(),
  audioType: "audio/webm",
} as WordRecord;

describe("lines", () => {
  it("accepts short plain codes and nothing that could steer a query", () => {
    expect(isLine("ghar")).toBe(true);
    expect(isLine("our-family-2026")).toBe(true);
    expect(isLine(newLine())).toBe(true);
    for (const bad of ["", "ab", "Ghar", "a b", "../x", "x&line=eq.y", "-abc", "a".repeat(33), 7, null]) {
      expect(isLine(bad)).toBe(false);
    }
  });

  it("makes a new line different every time", () => {
    expect(newLine()).not.toBe(newLine());
  });
});

describe("the store in Supabase", () => {
  it("sends the secret key and names the line on every read", async () => {
    const { seen, db } = standIn(() => ({ json: [] }));
    const store = new SupabaseStore(db);
    await store.snapshot("ours", NOW);
    await store.latest("ours");

    // Words, calls, the family's own replies, its promises and her needs for the page, then the newest word.
    expect(seen).toHaveLength(6);
    // The promises and her needs are asked for by family, which is the line: tests/slips.test.ts and below.
    const byFamily = seen.splice(3, 2);
    for (const call of byFamily) expect(call.path).toContain("family_id=eq.ours");
    for (const call of seen) {
      expect(call.headers.apikey).toBe("test-key");
      expect(call.headers.authorization).toBe("Bearer test-key");
      expect(call.path).toContain("line=eq.ours");
    }
  });

  it("keeps her needs under the family, and ticks only one that is this family's", async () => {
    const five = { en: "Rice", hi: "Rice", te: "Rice", ta: "Rice", kn: "Rice" };
    const need = { id: "w-amma-1-n1", fromId: "amma", text: five, wordId: "w-amma-1", createdAt: NOW.toISOString() };
    const { seen, db } = standIn((call) => ({ json: call.method === "PATCH" ? [{ id: need.id }] : {} }));
    const store = new SupabaseStore(db);
    await store.addNeeds("ours", [need]);
    expect(seen[0]).toMatchObject({ method: "POST", path: "/rest/v1/needs" });
    expect(seen[0].body).toMatchObject({ id: need.id, family_id: "ours", from_member: "amma", word_id: "w-amma-1", done_at: null });

    expect(await store.markNeed("ours", need.id, { done: true, byId: "karthik", at: NOW })).toBe(true);
    expect(seen[1].method).toBe("PATCH");
    expect(seen[1].path).toContain(`id=eq.${need.id}`);
    expect(seen[1].path).toContain("family_id=eq.ours");
    expect(seen[1].body).toEqual({ done_at: NOW.toISOString(), done_by: "karthik" });
  });

  it("says no for a need the family does not have, and keeps a sample one the first time", async () => {
    const { seen, db } = standIn((call) => ({ json: call.method === "PATCH" ? [] : {} }));
    const store = new SupabaseStore(db);
    expect(await store.markNeed("ours", "someone-elses", { done: true, byId: "karthik", at: NOW })).toBe(false);
    expect(seen).toHaveLength(1);

    const five = { en: "Glasses", hi: "Glasses", te: "Glasses", ta: "Glasses", kn: "Glasses" };
    const seed = { id: "n-sample-2", fromId: "ammamma", text: five, createdAt: NOW.toISOString() };
    expect(await store.markNeed("ours", seed.id, { done: true, byId: "karthik", at: NOW, seed })).toBe(true);
    expect(seen[2]).toMatchObject({ method: "POST", path: "/rest/v1/needs" });
    expect(seen[2].body).toMatchObject({ id: "n-sample-2", family_id: "ours", done_by: "karthik", done_at: NOW.toISOString() });
  });

  it("asks for nothing at all when the visitor has no line", async () => {
    const { seen, db } = standIn(() => ({ json: [] }));
    const store = new SupabaseStore(db);
    const sample = await store.snapshot(null, NOW);
    expect(sample.words.length).toBeGreaterThan(0);
    expect(await store.latest(null)).toBeNull();
    expect(await store.audio(null, "w-amma-1")).toBeNull();
    expect(seen).toHaveLength(0);
  });

  it("stores the clip under the line before it writes the row", async () => {
    const { seen, db } = standIn(() => ({ json: {} }));
    await new SupabaseStore(db).addWord("ours", record, new Uint8Array([1, 2, 3]));

    expect(seen.map((call) => `${call.method} ${call.path}`)).toEqual([
      "POST /storage/v1/object/voice/ours/w-amma-1.webm",
      "POST /rest/v1/words",
    ]);
    expect(seen[0].headers["content-type"]).toBe("audio/webm");
    expect(seen[1].body).toMatchObject({ id: "w-amma-1", line: "ours", from_id: "amma" });
  });

  it("does not write a row for a clip that failed to store", async () => {
    const { seen, db } = standIn(() => ({ status: 500, json: { message: "no" } }));
    await expect(
      new SupabaseStore(db).addWord("ours", record, new Uint8Array([1])),
    ).rejects.toThrow(/could not store/);
    expect(seen).toHaveLength(1);
  });

  it("gives a link to a clip only to the line that owns the word", async () => {
    const { seen, db } = standIn((call) => {
      if (call.path.startsWith("/rest/v1/words")) {
        // The database finds the word only when both the id and the line match.
        return { json: call.path.includes("line=eq.ours") ? [{ id: "w-amma-1", audio_type: "audio/webm" }] : [] };
      }
      return { json: { signedURL: "/object/sign/voice/ours/w-amma-1.webm?token=abc" } };
    });
    const store = new SupabaseStore(db);

    expect(await store.audio("ours", "w-amma-1")).toEqual({
      type: "audio/webm",
      url: "https://example.supabase.co/storage/v1/object/sign/voice/ours/w-amma-1.webm?token=abc",
    });
    expect(await store.audio("theirs", "w-amma-1")).toBeNull();

    // Only the owner's request reached storage, and the link it got is short-lived.
    const signing = seen.filter((call) => call.path.startsWith("/storage"));
    expect(signing).toHaveLength(1);
    expect(signing[0].path).toBe("/storage/v1/object/sign/voice/ours/w-amma-1.webm");
    expect((signing[0].body as { expiresIn: number }).expiresIn).toBeLessThanOrEqual(3600);
  });
});

describe("replies in Supabase", () => {
  it("stores the reading under the line, then the row", async () => {
    const { seen, db } = standIn(() => ({ json: {} }));
    const reply = await new SupabaseStore(db).addReply(
      "ours",
      { toId: "amma", text: "Exams went well.", spoken: "పరీక్షలు బాగా జరిగాయి.", at: NOW },
      new Uint8Array([1, 2]),
    );
    expect(seen.map((call) => `${call.method} ${call.path}`)).toEqual([
      `POST /storage/v1/object/voice/ours/replies/${reply.id}.wav`,
      "POST /rest/v1/replies",
    ]);
    expect(seen[1].body).toMatchObject({ line: "ours", to_id: "amma", delivered: false });
  });

  it("lists only her unheard replies on her line, and says which can be played", async () => {
    const { seen, db } = standIn((call) => {
      if (call.path.startsWith("/rest/v1/replies")) {
        return {
          json: [
            { id: "r-1", to_id: "amma", body: "a", spoken: "అ", at: "2026-12-25T04:30:00Z", delivered: false },
            { id: "r-2", to_id: "amma", body: "b", spoken: "ఆ", at: "2026-12-25T04:31:00Z", delivered: false },
          ],
        };
      }
      // Only the first reply has a clip in storage.
      return call.path.endsWith("/r-1.wav") ? { json: { signedURL: "/object/sign/x?token=t" } } : { status: 400, json: { error: "not_found" } };
    });
    const waiting = await new SupabaseStore(db).waitingReplies("ours", "amma");
    expect(waiting.map((reply) => [reply.id, reply.hasVoice])).toEqual([["r-1", true], ["r-2", false]]);
    expect(seen[0].path).toContain("line=eq.ours");
    expect(seen[0].path).toContain("to_id=eq.amma");
    expect(seen[0].path).toContain("delivered=is.false");
  });

  it("will not play or mark a reply for another line", async () => {
    const { seen, db } = standIn((call) => ({
      json: call.path.includes("line=eq.ours") ? [{ id: "r-1" }] : [],
    }));
    const store = new SupabaseStore(db);
    expect(await store.replyVoice("theirs", "r-1")).toBeNull();
    expect(await store.markReplyHeard("theirs", "r-1")).toBe(false);
    expect(await store.markReplyHeard(null, "r-1")).toBe(false);
    // Nothing was signed and nothing was changed for the stranger.
    expect(seen.filter((call) => call.method !== "GET")).toEqual([]);

    expect(await store.markReplyHeard("ours", "r-1", NOW)).toBe(true);
    const change = seen.find((call) => call.method === "PATCH");
    expect(change?.path).toBe("/rest/v1/replies?id=eq.r-1&line=eq.ours");
    expect(change?.body).toEqual({ delivered: true, heard_at: NOW.toISOString() });
  });
});

describe("the credit guard in Supabase", () => {
  it("checks the shared totals before a call and refuses past the cap", async () => {
    const { seen, db } = standIn(() => ({ json: [{ total: 61.5, today: 38 }] }));
    const meter = new SupabaseMeter(db, limits, () => NOW);

    await expect(meter.guard(1.5)).resolves.toBeUndefined();
    await expect(meter.guard(2.5)).rejects.toMatchObject({ reason: "daily_cap" });
    expect(seen[0].path).toBe("/rest/v1/rpc/ledger_totals");
    expect(seen[0].body).toEqual({ for_day: "2026-12-25" });
  });

  it("protects the reserve", async () => {
    const { db } = standIn(() => ({ json: [{ total: 575, today: 0 }] }));
    const meter = new SupabaseMeter(db, limits, () => NOW);
    await expect(meter.guard(1)).resolves.toBeUndefined();
    await expect(meter.guard(2)).rejects.toMatchObject({ reason: "floor" });
  });

  it("refuses to spend when the ledger cannot be read", async () => {
    const { db } = standIn(() => ({ status: 503, json: { message: "down" } }));
    await expect(new SupabaseMeter(db, limits, () => NOW).guard(0.1)).rejects.toThrow(/could not run/);
  });

  it("writes each charge with its day in India", async () => {
    const { seen, db } = standIn(() => ({ json: {} }));
    // 11:30 PM UTC on the 25th is already the 26th in India.
    const late = new Date("2026-12-25T23:30:00Z");
    await new SupabaseMeter(db, limits, () => late).charge({
      product: "stt",
      model: "saaras:v4",
      units: 7,
      unit: "seconds",
      credits: 0.05721,
    });
    expect(seen[0].path).toBe("/rest/v1/ledger");
    expect(seen[0].body).toMatchObject({ day: "2026-12-26", product: "stt", credits: 0.0572 });
  });

  it("stops spending on this server once a charge could not be written down", async () => {
    let writesFail = true;
    const { db } = standIn((call) =>
      call.path === "/rest/v1/ledger" && writesFail
        ? { status: 500, json: { message: "no" } }
        : { json: [{ total: 0, today: 0 }] },
    );
    const meter = new SupabaseMeter(db, limits, () => NOW);
    await expect(
      meter.charge({ product: "chat", units: 10, unit: "tokens", credits: 0.01 }),
    ).rejects.toThrow();
    writesFail = false;
    await expect(meter.guard(0.01)).rejects.toBeInstanceOf(BudgetError);
    await expect(meter.guard(0.01)).rejects.toMatchObject({ reason: "unrecorded" });
  });
});

describe("serving a clip", () => {
  const clip = new Uint8Array([10, 11, 12, 13, 14, 15, 16, 17, 18, 19]);
  const bytes = async (response: Response) => [...new Uint8Array(await response.arrayBuffer())];

  it("sends the whole clip when no part is asked for, and says parts are possible", async () => {
    const response = serveClip(clip, "audio/webm", null);
    expect(response.status).toBe(200);
    expect(response.headers.get("accept-ranges")).toBe("bytes");
    expect(response.headers.get("content-length")).toBe("10");
    expect(await bytes(response)).toHaveLength(10);
  });

  it("answers the first two bytes, which is what Safari asks before it will play", async () => {
    const response = serveClip(clip, "audio/mp4", "bytes=0-1");
    expect(response.status).toBe(206);
    expect(response.headers.get("content-range")).toBe("bytes 0-1/10");
    expect(await bytes(response)).toEqual([10, 11]);
  });

  it("handles open ends, tails and ranges past the end", async () => {
    expect(await bytes(serveClip(clip, "audio/webm", "bytes=7-"))).toEqual([17, 18, 19]);
    expect(await bytes(serveClip(clip, "audio/webm", "bytes=-3"))).toEqual([17, 18, 19]);
    expect(serveClip(clip, "audio/webm", "bytes=4-99").headers.get("content-range")).toBe("bytes 4-9/10");
    const past = serveClip(clip, "audio/webm", "bytes=50-60");
    expect(past.status).toBe(416);
    expect(past.headers.get("content-range")).toBe("bytes */10");
  });
});

describe("deleting what is kept, in Supabase", () => {
  const family = "f-0123456789abcdef01234567";

  it("purges one line: its files, folder by folder, then its rows in every table", async () => {
    const { seen, db } = standIn((entry) => {
      if (!entry.path.startsWith("/storage/v1/object/list/")) return { json: [] };
      const prefix = (entry.body as { prefix: string }).prefix;
      if (prefix === family) return { json: [{ name: "w-1.webm", id: "x" }, { name: "papers", id: null }] };
      if (prefix === `${family}/papers`) return { json: [{ name: "w-1.jpg", id: "y" }] };
      return { json: [{ name: "r-1.wav", id: "z" }] };
    });
    await new SupabaseStore(db).purgeLine(family);

    const lists = seen.filter((s) => s.path === "/storage/v1/object/list/voice");
    expect(lists.map((s) => (s.body as { prefix: string }).prefix)).toEqual([family, `${family}/papers`, `${family}/replies`]);
    const removed = seen.filter((s) => s.method === "DELETE" && s.path === "/storage/v1/object/voice");
    // The folder itself is not a file and is not named.
    expect(removed.map((s) => s.body)).toEqual([
      { prefixes: [`${family}/w-1.webm`, `${family}/papers/w-1.jpg`, `${family}/replies/r-1.wav`] },
    ]);
    const rows = seen.filter((s) => s.method === "DELETE" && s.path.startsWith("/rest/v1/"));
    expect(rows.map((s) => s.path)).toEqual([
      `/rest/v1/words?line=eq.${family}`,
      `/rest/v1/calls?line=eq.${family}`,
      `/rest/v1/replies?line=eq.${family}`,
      `/rest/v1/promises?family_id=eq.${family}`,
      `/rest/v1/needs?family_id=eq.${family}`,
    ]);
    // Files go before rows, so a failure part way can be tried again.
    expect(seen.indexOf(removed[0])).toBeLessThan(seen.indexOf(rows[0]));
    await expect(new SupabaseStore(db).purgeLine("")).rejects.toThrow();
  });

  it("clears old sample rows, and every question and every delete leaves families out", async () => {
    const before = new Date("2026-11-25T04:30:00Z");
    const { seen, db } = standIn((entry) => {
      if (entry.method !== "GET") return { json: [] };
      if (entry.path.startsWith("/rest/v1/words")) return { json: [{ id: "w-1", line: "abc123", audio_type: "audio/webm" }] };
      if (entry.path.startsWith("/rest/v1/replies")) return { json: [{ id: "r-1", line: "abc123" }] };
      return { json: [] };
    });
    expect(await new SupabaseStore(db).clearOldSampleData(before)).toBe(2);

    const asked = seen.filter((s) => s.method === "GET");
    expect(asked).toHaveLength(5);
    for (const call of asked) {
      expect(call.path).toMatch(/(line|family_id)=not\.like\.f-\*/);
      expect(call.path).toContain(`=lt.${before.toISOString()}`);
    }
    const files = seen.filter((s) => s.path === "/storage/v1/object/voice").map((s) => s.body);
    expect(files).toEqual([
      { prefixes: ["abc123/w-1.webm", "abc123/papers/w-1.png", "abc123/papers/w-1.jpg"] },
      { prefixes: ["abc123/replies/r-1.wav"] },
    ]);
    const deleted = seen.filter((s) => s.method === "DELETE" && s.path.startsWith("/rest/v1/")).map((s) => s.path);
    expect(deleted).toEqual([
      '/rest/v1/words?id=in.("w-1")&line=not.like.f-*',
      '/rest/v1/replies?id=in.("r-1")&line=not.like.f-*',
    ]);
  });

  it("stops, and removes nothing, if it is ever handed a family's row", async () => {
    const { seen, db } = standIn((entry) =>
      entry.method === "GET" && entry.path.startsWith("/rest/v1/words")
        ? { json: [{ id: "w-9", line: family, audio_type: null }] }
        : { json: [] },
    );
    await expect(new SupabaseStore(db).clearOldSampleData(new Date())).rejects.toThrow(/not on a sample line/);
    expect(seen.filter((s) => s.method === "DELETE")).toEqual([]);
  });
});
