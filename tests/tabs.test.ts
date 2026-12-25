/**
 * Stage 2: the tabs, the call history, word sent back and when she heard it,
 * and where each person stands with their link.
 */
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { clockTime, daysApart, istMoment } from "../lib/domain/when";
import { seatOf } from "../lib/family/seats";
import { MOST_PEOPLE, readPerson } from "../lib/family/setup";
import { family } from "../lib/fixtures/family";
import { JOIN_LINE, joinMessage } from "../lib/i18n/invite";
import { UI_LANGS } from "../lib/i18n/languages";
import { TAB_IDS, tabFor, tabPath } from "../lib/nav/tabs";
import type { InviteRecord, SessionRecord } from "../lib/people/shared";
import { FileStore } from "../lib/store/file";
import { buildSnapshot, CALLS_LISTED, REPLIES_KEPT, type ReplyRecord } from "../lib/store/shared";
import { SupabaseStore } from "../lib/store/supabase";
import { Supabase } from "../lib/supabase/rest";

const NOW = new Date("2026-12-26T14:00:00Z"); // 7:30 PM in India

describe("the four tabs", () => {
  it("each have one address, and every address finds its tab", () => {
    for (const lang of UI_LANGS) {
      for (const tab of TAB_IDS) expect(tabFor(tabPath(tab, lang))).toBe(tab);
    }
    expect(tabFor("/en/family/")).toBe("today");
    expect(tabFor("/te/family/people")).toBe("people");
    expect(tabFor("/hi/family/calls")).toBe("calls");
    expect(tabFor("/ta/radio")).toBe("radio");
  });

  it("are not shown on her dial, the home page or the set-up page", () => {
    for (const outside of ["/", "/start", "/te/call/amma", "/en/family/unknown", "/en/radio/more", "/link/used"]) {
      expect(tabFor(outside)).toBeNull();
    }
  });
});

describe("times on the clock in India", () => {
  it("turns days ago and a clock time into a moment", () => {
    expect(istMoment(NOW, 0, "19:30").toISOString()).toBe(NOW.toISOString());
    expect(istMoment(NOW, 2, "20:10").toISOString()).toBe("2026-12-24T14:40:00.000Z");
    // Just after midnight in India is still the day before in UTC.
    expect(istMoment(new Date("2026-12-26T19:00:00Z"), 0, "00:15").toISOString()).toBe("2026-12-26T18:45:00.000Z");
  });

  it("reads a moment as she would see it on her clock", () => {
    expect(clockTime(new Date("2026-12-26T14:11:00Z"))).toBe("7:41 PM");
    expect(clockTime(new Date("2026-12-26T03:05:00Z"))).toBe("8:35 AM");
  });
});

describe("the call history", () => {
  it("gives the sample family calls that agree with its week and its ring", () => {
    const snapshot = buildSnapshot({ words: [], calls: [], replies: [] }, NOW);
    const thisWeek = snapshot.calls.filter((call) => NOW.getTime() - new Date(call.at).getTime() < 7 * 86_400_000);
    expect(thisWeek).toHaveLength(family.week.realCalls);
    expect(thisWeek.reduce((sum, call) => sum + call.minutes, 0)).toBe(family.week.minutesTogether);
    for (const bond of family.bonds) {
      const latest = snapshot.calls.find((call) => call.withId === bond.memberId);
      expect(latest).toBeDefined();
      // Counted in days on the calendar in India, as the ring counts them.
      expect(daysApart(new Date(latest!.at), NOW)).toBe(bond.daysSince);
    }
    expect("pastCalls" in snapshot).toBe(false);
  });

  it("puts a visitor's own calls first, newest first, and keeps the list short", () => {
    const calls = Array.from({ length: 20 }, (_, index) => ({
      id: `c-${index}`,
      withId: "amma",
      minutes: 5,
      at: new Date(NOW.getTime() - index * 60_000).toISOString(),
    }));
    const snapshot = buildSnapshot({ words: [], calls: [...calls].reverse(), replies: [] }, NOW);
    expect(snapshot.calls).toHaveLength(CALLS_LISTED);
    expect(snapshot.calls[0].id).toBe("c-0");
    expect(snapshot.calls.map((call) => call.at)).toEqual([...snapshot.calls.map((call) => call.at)].sort().reverse());
  });
});

describe("word sent back, and when she heard it", () => {
  let dir: string;
  let store: FileStore;
  beforeEach(async () => {
    dir = await fs.mkdtemp(path.join(os.tmpdir(), "maa-heard-"));
    store = new FileStore(dir);
  });
  afterEach(async () => {
    await fs.rm(dir, { recursive: true, force: true });
  });

  it("shows on the family's page as on its way, then as heard at a time", async () => {
    const sent = new Date("2026-12-26T14:05:00Z");
    const reply = await store.addReply("line-one-two", { toId: "amma", text: "I will call on Sunday.", spoken: "ఆదివారం ఫోన్ చేస్తాను.", fromId: "karthik", at: sent });
    let page = await store.snapshot("line-one-two", NOW);
    expect(page.replies[0]).toMatchObject({ id: reply.id, toId: "amma", fromId: "karthik", heard: false });
    expect(page.replies[0].heardAt).toBeUndefined();

    const heard = new Date("2026-12-26T14:11:00Z");
    expect(await store.markReplyHeard("line-one-two", reply.id, heard)).toBe(true);
    page = await store.snapshot("line-one-two", NOW);
    expect(page.replies[0]).toMatchObject({ heard: true, heardAt: heard.toISOString() });
    expect(clockTime(new Date(page.replies[0].heardAt!))).toBe("7:41 PM");
  });

  it("keeps the first time she heard it, however often she listens again", async () => {
    const reply = await store.addReply("line-one-two", { toId: "amma", text: "a", spoken: "b" });
    await store.markReplyHeard("line-one-two", reply.id, new Date("2026-12-26T14:11:00Z"));
    await store.markReplyHeard("line-one-two", reply.id, new Date("2026-12-26T16:00:00Z"));
    expect((await store.snapshot("line-one-two", NOW)).replies[0].heardAt).toBe("2026-12-26T14:11:00.000Z");
  });

  it("tells a waiting page which of its replies she has now heard, and nothing about another line", async () => {
    const first = await store.addReply("line-one-two", { toId: "amma", text: "a", spoken: "b" });
    const second = await store.addReply("line-one-two", { toId: "amma", text: "c", spoken: "d" });
    expect(await store.heardAmong("line-one-two", [first.id, second.id])).toEqual([]);
    await store.markReplyHeard("line-one-two", second.id);
    expect(await store.heardAmong("line-one-two", [first.id, second.id])).toEqual([second.id]);
    expect(await store.heardAmong("another-line", [second.id])).toEqual([]);
    expect(await store.heardAmong(null, [second.id])).toEqual([]);
    expect(await store.heardAmong("line-one-two", [])).toEqual([]);
  });

  it("stays on the line it was sent on, newest first, a few at a time", async () => {
    for (let index = 0; index < REPLIES_KEPT + 3; index++) {
      await store.addReply("line-one-two", { toId: "amma", text: `word ${index}`, spoken: "x", at: new Date(NOW.getTime() + index * 1000) });
    }
    const mine = (await store.snapshot("line-one-two", NOW)).replies;
    expect(mine).toHaveLength(REPLIES_KEPT);
    expect(mine[0].text).toBe(`word ${REPLIES_KEPT + 2}`);
    expect((await store.snapshot("another-line", NOW)).replies).toEqual([]);
    expect((await store.snapshot(null, NOW)).replies).toEqual([]);
  });
});

describe("the hosted store, with or without the newer reply columns", () => {
  const config = { url: "https://db.example", key: "k" };
  type Sent = { method: string; url: string; body?: Record<string, unknown> };
  function fake(answer: (sent: Sent) => Response | undefined) {
    const sent: Sent[] = [];
    const send = (async (url: RequestInfo | URL, init?: RequestInit) => {
      const entry: Sent = { method: init?.method ?? "GET", url: String(url), body: init?.body ? JSON.parse(String(init.body)) : undefined };
      sent.push(entry);
      return answer(entry) ?? new Response("[]", { status: 200 });
    }) as typeof fetch;
    return { store: new SupabaseStore(new Supabase(config, send)), sent };
  }
  const missing = (column: string) =>
    new Response(JSON.stringify({ code: "PGRST204", message: `Could not find the '${column}' column of 'replies' in the schema cache` }), { status: 400 });

  it("reads replies with every column the table has", async () => {
    const { store, sent } = fake((s) =>
      s.url.includes("/replies?")
        ? new Response(JSON.stringify([{ id: "r-1", to_id: "amma", body: "hello", spoken: "x", at: NOW.toISOString(), delivered: true, heard_at: "2026-12-26T14:11:00Z", from_id: "m-you" }]), { status: 200 })
        : undefined,
    );
    const page = await store.snapshot("line-one-two", NOW);
    expect(sent.find((s) => s.url.includes("/replies?"))?.url).toContain("select=*&line=eq.line-one-two&order=at.desc&limit=5");
    expect(page.replies[0]).toMatchObject({ id: "r-1", heard: true, heardAt: "2026-12-26T14:11:00Z", fromId: "m-you" });
  });

  it("reads an older table, which has no heard time, as heard without a time", async () => {
    const { store } = fake((s) =>
      s.url.includes("/replies?")
        ? new Response(JSON.stringify([{ id: "r-1", to_id: "amma", body: "hello", spoken: "x", at: NOW.toISOString(), delivered: true }]), { status: 200 })
        : undefined,
    );
    const [reply] = (await store.snapshot("line-one-two", NOW)).replies;
    expect(reply.heard).toBe(true);
    expect(reply.heardAt).toBeUndefined();
  });

  it("keeps the time she heard it, and still marks it heard on an older table", async () => {
    const found = (s: Sent) => (s.method === "GET" ? new Response(JSON.stringify([{ id: "r-1", delivered: false }]), { status: 200 }) : undefined);
    const newer = fake(found);
    expect(await newer.store.markReplyHeard("line-one-two", "r-1", new Date("2026-12-26T14:11:00Z"))).toBe(true);
    expect(newer.sent.filter((s) => s.method === "PATCH").map((s) => s.body)).toEqual([{ delivered: true, heard_at: "2026-12-26T14:11:00.000Z" }]);

    const older = fake((s) => found(s) ?? (s.method === "PATCH" && "heard_at" in (s.body ?? {}) ? missing("heard_at") : undefined));
    expect(await older.store.markReplyHeard("line-one-two", "r-1", new Date("2026-12-26T14:11:00Z"))).toBe(true);
    expect(older.sent.filter((s) => s.method === "PATCH").map((s) => s.body)).toEqual([
      { delivered: true, heard_at: "2026-12-26T14:11:00.000Z" },
      { delivered: true },
    ]);
  });

  it("does not move the time when she listens again", async () => {
    const { store, sent } = fake((s) => (s.method === "GET" ? new Response(JSON.stringify([{ id: "r-1", delivered: true }]), { status: 200 }) : undefined));
    expect(await store.markReplyHeard("line-one-two", "r-1")).toBe(true);
    expect(sent.some((s) => s.method === "PATCH")).toBe(false);
  });

  it("still sends a reply on an older table, without the writer's name", async () => {
    const { store, sent } = fake((s) => (s.method === "POST" && s.url.endsWith("/replies") && "from_id" in (s.body ?? {}) ? missing("from_id") : undefined));
    const reply = await store.addReply("line-one-two", { toId: "amma", text: "hello", spoken: "x", fromId: "m-you" });
    const writes = sent.filter((s) => s.method === "POST" && s.url.endsWith("/replies"));
    expect(writes).toHaveLength(2);
    expect(writes[1].body).not.toHaveProperty("from_id");
    expect(writes[1].body).toMatchObject({ id: reply.id, to_id: "amma", body: "hello" });
  });

  it("asks about heard replies only on its own line, and never passes on an odd id", async () => {
    const { store, sent } = fake(() => new Response(JSON.stringify([{ id: "r-amma-1" }]), { status: 200 }));
    expect(await store.heardAmong("line-one-two", ["r-amma-1", "x)&line=eq.other", "r-amma-2"])).toEqual(["r-amma-1"]);
    expect(sent).toHaveLength(1);
    expect(sent[0].url).toContain("line=eq.line-one-two&id=in.(r-amma-1,r-amma-2)&delivered=is.true");
    expect(await store.heardAmong("line-one-two", ["bad id"])).toEqual([]);
    expect(await store.heardAmong(null, ["r-amma-1"])).toEqual([]);
    expect(sent).toHaveLength(1);
  });

  it("does not swallow any other failure", async () => {
    const { store } = fake((s) => (s.method === "POST" ? new Response("down", { status: 503 }) : undefined));
    await expect(store.addReply("line-one-two", { toId: "amma", text: "hello", spoken: "x", fromId: "m-you" })).rejects.toThrow();
  });
});

describe("where each person stands with their link", () => {
  const invite = (over: Partial<InviteRecord>): InviteRecord => ({
    tokenHash: "h", familyId: "f-1", memberId: "m-amma", kind: "personal",
    expiresAt: "2027-01-02T00:00:00Z", usedAt: null, revokedAt: null, createdAt: "2026-12-26T00:00:00Z", ...over,
  });
  const session = (over: Partial<SessionRecord>): SessionRecord => ({
    tokenHash: "s", familyId: "f-1", memberId: "m-amma", accountId: null, device: "Android phone",
    createdAt: "2026-12-26T05:00:00Z", lastSeenAt: "2026-12-26T13:00:00Z", revokedAt: null, ...over,
  });

  it("is none before any link is made", () => {
    expect(seatOf("m-amma", [], [], NOW)).toEqual({ state: "none" });
    expect(seatOf("m-amma", [invite({ memberId: "m-nanna" })], [session({ memberId: "m-nanna" })], NOW)).toEqual({ state: "none" });
  });

  it("is sent while a link is out and good", () => {
    expect(seatOf("m-amma", [invite({})], [], NOW)).toEqual({ state: "sent", until: "2027-01-02T00:00:00Z" });
  });

  it("is joined once a device of theirs is in, from the first one", () => {
    const seat = seatOf("m-amma", [invite({ usedAt: "2026-12-26T05:00:00Z" })], [session({ createdAt: "2026-12-26T09:00:00Z" }), session({})], NOW);
    expect(seat).toEqual({ state: "joined", since: "2026-12-26T05:00:00Z" });
  });

  it("is lapsed when the link ran out, was cancelled, or its device has left", () => {
    expect(seatOf("m-amma", [invite({ expiresAt: "2026-12-26T13:59:00Z" })], [], NOW)).toEqual({ state: "lapsed" });
    expect(seatOf("m-amma", [invite({ revokedAt: "2026-12-26T10:00:00Z" })], [], NOW)).toEqual({ state: "lapsed" });
    expect(seatOf("m-amma", [invite({ usedAt: "2026-12-26T05:00:00Z" })], [session({ revokedAt: "2026-12-26T12:00:00Z" })], NOW)).toEqual({ state: "lapsed" });
  });

  it("goes by the newest link", () => {
    const old = invite({ revokedAt: "2026-12-26T10:00:00Z", createdAt: "2026-12-25T00:00:00Z" });
    expect(seatOf("m-amma", [old, invite({ createdAt: "2026-12-26T11:00:00Z" })], [], NOW).state).toBe("sent");
  });
});

describe("adding someone to a family", () => {
  it("takes another elder in any of her languages", () => {
    const read = readPerson({ role: "elder", name: " Nanna ", kin: "father", lang: "ml", place: "Kochi", phone: "98480 12345" });
    expect(read).toEqual({ ok: true, input: { role: "elder", name: "Nanna", nameNative: undefined, kin: "father", gender: "male", lang: "ml", place: "Kochi", phone: "+919848012345" } });
  });

  it("takes a reader only in a language the pages are written in", () => {
    expect(readPerson({ role: "family", name: "Anu", kin: "sister", lang: "te" })).toMatchObject({ ok: true, input: { role: "family", gender: "female", lang: "te" } });
    expect(readPerson({ role: "family", name: "Anu", kin: "sister", lang: "ml" })).toEqual({ ok: false, problem: "language" });
  });

  it("names the first thing that is wrong", () => {
    expect(readPerson({ role: "boss", name: "A", lang: "te" })).toEqual({ ok: false, problem: "role" });
    expect(readPerson({ role: "elder", name: "  ", lang: "te" })).toEqual({ ok: false, problem: "name" });
    expect(readPerson({ role: "elder", name: "A", kin: "sister", lang: "te" })).toEqual({ ok: false, problem: "kin" });
    expect(readPerson({ role: "family", name: "A", kin: "mother", lang: "en" })).toEqual({ ok: false, problem: "kin" });
    expect(readPerson({ role: "elder", name: "A", kin: "mother", lang: "te", phone: "123" })).toEqual({ ok: false, problem: "phone" });
    expect(readPerson(null).ok).toBe(false);
    expect(MOST_PEOPLE).toBeGreaterThan(3);
  });

  it("sends a reader a line in their own language, with the link on its own line", () => {
    for (const lang of UI_LANGS) expect(JOIN_LINE[lang].length).toBeGreaterThan(20);
    const message = joinMessage("Anu", "te", "https://x.test/join/abc");
    expect(message.split("\n")).toEqual([`Anu: ${JOIN_LINE.te}`, "https://x.test/join/abc"]);
    expect(joinMessage("Anu", "ml", "https://x.test/join/abc")).toContain(JOIN_LINE.en);
  });
});

describe("a reply's record", () => {
  it("carries who wrote it only when that is known", () => {
    const base: ReplyRecord = { id: "r", toId: "amma", text: "a", spoken: "b", at: NOW.toISOString(), delivered: false };
    const snapshot = buildSnapshot({ words: [], calls: [], replies: [base, { ...base, id: "r2", fromId: "m-anu", at: new Date(NOW.getTime() + 1).toISOString() }] }, NOW);
    expect(snapshot.replies.map((reply) => reply.fromId)).toEqual(["m-anu", undefined]);
  });
});
