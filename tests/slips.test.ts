/**
 * Stage 3: a promise to call, written as a booking slip. Whether it is open,
 * due, kept or missed is worked out from the time and the calls counted.
 */
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { family } from "../lib/fixtures/family";
import { madeByRule, promiseSentence } from "../lib/pipeline/promiseWord";
import { calendarFile } from "../lib/rules/calendar";
import { decideCallTime, proposalFor } from "../lib/rules/callTime";
import { keptInARow, SLIP_RULES, slipNo, toSlips, type CountedCall, type PromiseLike } from "../lib/rules/slips";
import { FileStore } from "../lib/store/file";
import { buildSnapshot } from "../lib/store/shared";
import { SupabaseStore } from "../lib/store/supabase";
import { Supabase } from "../lib/supabase/rest";

// Saturday 26 December 2026, 10:00 in the morning in India.
const NOW = new Date("2026-12-26T04:30:00Z");
const at = (iso: string) => new Date(iso);
const minutes = (count: number) => count * 60_000;
const promise = (over: Partial<PromiseLike> = {}): PromiseLike => ({
  id: "p-amma-1",
  byId: "karthik",
  toId: "amma",
  at: "2026-12-27T12:30:00.000Z", // Sunday, 6:00 PM in India
  ...over,
});
const call = (over: Partial<CountedCall> = {}): CountedCall => ({
  id: "c-1",
  withId: "amma",
  minutes: 15,
  at: "2026-12-27T12:40:00.000Z",
  ...over,
});

describe("where a booking slip stands", () => {
  const due = at("2026-12-27T12:30:00Z");

  it("is open until half an hour before its time, then due", () => {
    expect(toSlips([promise()], [], NOW)[0].status).toBe("open");
    expect(toSlips([promise()], [], new Date(due.getTime() - minutes(31)))[0].status).toBe("open");
    expect(toSlips([promise()], [], new Date(due.getTime() - minutes(30)))[0].status).toBe("due");
    expect(toSlips([promise()], [], new Date(due.getTime() + minutes(SLIP_RULES.lateMinutes)))[0].status).toBe("due");
  });

  it("is missed once the time has gone by with no call", () => {
    const later = new Date(due.getTime() + minutes(SLIP_RULES.lateMinutes) + 1);
    expect(toSlips([promise()], [], later)[0].status).toBe("missed");
    // A call to someone else, or one a day late, does not keep it.
    const wrong = [call({ withId: "nanna" }), call({ id: "c-2", at: "2026-12-28T14:00:00.000Z" })];
    expect(toSlips([promise()], wrong, later)[0].status).toBe("missed");
  });

  it("is kept by a real call a little early or a little late, and says which call", () => {
    for (const offset of [-SLIP_RULES.earlyMinutes, -20, 0, 10, SLIP_RULES.lateMinutes]) {
      const counted = call({ at: new Date(due.getTime() + minutes(offset)).toISOString() });
      const [slip] = toSlips([promise()], [counted], NOW);
      expect(slip.status).toBe("kept");
      expect(slip.kept).toEqual({ callId: "c-1", at: counted.at, minutes: 15 });
    }
    const tooEarly = call({ at: new Date(due.getTime() - minutes(SLIP_RULES.earlyMinutes) - 1).toISOString() });
    expect(toSlips([promise()], [tooEarly], NOW)[0].status).toBe("open");
  });

  it("lets one call keep one promise, the one nearest its time", () => {
    const morning = promise({ id: "p-a", at: "2026-12-27T04:30:00.000Z" }); // 10:00 AM
    const evening = promise({ id: "p-b", at: "2026-12-27T12:30:00.000Z" }); // 6:00 PM
    const counted = call({ at: "2026-12-27T12:00:00.000Z" }); // 5:30 PM, within reach of both
    const later = at("2026-12-29T00:00:00Z");
    const slips = toSlips([morning, evening], [counted], later);
    const byId = Object.fromEntries(slips.map((slip) => [slip.id, slip.status]));
    // The morning slip is looked at first and takes the only call in reach.
    expect(byId).toEqual({ "p-a": "kept", "p-b": "missed" });

    const two = [counted, call({ id: "c-2", at: "2026-12-27T04:40:00.000Z" })];
    const both = toSlips([morning, evening], two, later);
    expect(both.every((slip) => slip.status === "kept")).toBe(true);
    expect(both.find((slip) => slip.id === "p-a")?.kept?.callId).toBe("c-2");
    expect(both.find((slip) => slip.id === "p-b")?.kept?.callId).toBe("c-1");
  });

  it("lists what needs doing first, soonest first, then what is settled, newest first", () => {
    const slips = toSlips(
      [
        promise({ id: "p-old-missed", at: "2026-12-20T12:30:00.000Z" }),
        promise({ id: "p-kept", at: "2026-12-24T14:30:00.000Z" }),
        promise({ id: "p-later", at: "2026-12-28T12:30:00.000Z" }),
        promise({ id: "p-due", at: "2026-12-26T04:45:00.000Z" }),
      ],
      [call({ at: "2026-12-24T14:40:00.000Z" })],
      NOW,
    );
    expect(slips.map((slip) => `${slip.id}:${slip.status}`)).toEqual([
      "p-due:due",
      "p-later:open",
      "p-kept:kept",
      "p-old-missed:missed",
    ]);
  });

  it("counts promises kept in a row, back from the newest that is settled", () => {
    const settled = (id: string, day: string, kept: boolean) => ({
      slip: promise({ id, at: `2026-12-${day}T12:30:00.000Z` }),
      calls: kept ? [call({ id: `c-${id}`, at: `2026-12-${day}T12:35:00.000Z` })] : [],
    });
    const runOf = (pattern: boolean[]) => {
      const made = pattern.map((kept, index) => settled(`p-${index}`, String(10 + index), kept));
      return keptInARow(toSlips(made.map((m) => m.slip), made.flatMap((m) => m.calls), NOW));
    };
    expect(runOf([false, true, true, true])).toBe(3);
    expect(runOf([true, true, false])).toBe(0);
    expect(runOf([])).toBe(0);
    // A promise still to come neither adds to the run nor breaks it.
    expect(keptInARow(toSlips([promise(), promise({ id: "p-k", at: "2026-12-24T12:30:00.000Z" })], [call({ at: "2026-12-24T12:31:00.000Z" })], NOW))).toBe(1);
  });

  it("prints a number that stays the same for the same promise", () => {
    expect(slipNo("p-amma-1", "2026-12-27T12:30:00.000Z")).toMatch(/^26-\d{4}$/);
    expect(slipNo("p-amma-1", "2026-12-27T12:30:00.000Z")).toBe(slipNo("p-amma-1", "2026-12-27T12:30:00.000Z"));
    expect(slipNo("p-amma-2", "2026-12-27T12:30:00.000Z")).not.toBe(slipNo("p-amma-1", "2026-12-27T12:30:00.000Z"));
  });
});

describe("the sample family's slips", () => {
  it("always shows one to come, three kept in a row and one missed", () => {
    for (const now of [NOW, at("2027-01-03T16:00:00Z"), at("2026-12-28T19:00:00Z")]) {
      const snapshot = buildSnapshot({ words: [], calls: [], replies: [] }, now);
      const count = (status: string) => snapshot.slips.filter((slip) => slip.status === status).length;
      expect([count("open") + count("due"), count("kept"), count("missed")]).toEqual([1, 3, 1]);
      expect(snapshot.keptInARow).toBe(3);
      expect("pastPromises" in snapshot).toBe(false);
      // Each kept slip names a call the Calls tab also lists.
      for (const slip of snapshot.slips.filter((item) => item.kept)) {
        expect(snapshot.calls.some((item) => item.id === slip.kept?.callId)).toBe(true);
      }
    }
    expect(family.pastPromises).toHaveLength(5);
  });

  it("is stamped when a visitor counts the call they promised", () => {
    const soon = new Date(NOW.getTime() + minutes(20)).toISOString();
    const mine = { id: "p-amma-x", byId: "karthik", toId: "amma", at: soon, createdAt: NOW.toISOString() };
    const before = buildSnapshot({ words: [], calls: [], replies: [], promises: [mine] }, NOW);
    expect(before.slips[0]).toMatchObject({ id: "p-amma-x", status: "due" });
    const counted = { id: "c-x", withId: "amma", minutes: 15, at: new Date(NOW.getTime() + minutes(25)).toISOString() };
    const after = buildSnapshot({ words: [], calls: [counted], replies: [], promises: [mine] }, new Date(NOW.getTime() + minutes(26)));
    expect(after.slips.find((slip) => slip.id === "p-amma-x")).toMatchObject({ status: "kept", kept: { callId: "c-x", minutes: 15 } });
    expect(after.keptInARow).toBe(4);
  });
});

describe("a time that can be promised", () => {
  it("is the same rule whether it arrives as a moment or as a day and a clock time", () => {
    const sunday = at("2026-12-27T12:30:00Z");
    expect(proposalFor(sunday, NOW)).toEqual({ dayOffset: 1, hour: 18, minute: 0 });
    const decided = decideCallTime(proposalFor(sunday, NOW), NOW);
    expect(decided.ok && decided.at.toISOString()).toBe(sunday.toISOString());
    // Just after midnight in India is tomorrow there, though still today in UTC.
    expect(proposalFor(at("2026-12-26T19:00:00Z"), NOW)).toEqual({ dayOffset: 1, hour: 0, minute: 30 });
  });

  it("refuses the past, the middle of the night and more than a week away", () => {
    const reason = (iso: string) => {
      const decided = decideCallTime(proposalFor(at(iso), NOW), NOW);
      return decided.ok ? "ok" : decided.reason;
    };
    expect(reason("2026-12-25T12:30:00Z")).toBe("past");
    expect(reason("2026-12-26T04:35:00Z")).toBe("too_soon");
    expect(reason("2026-12-26T19:00:00Z")).toBe("too_early");
    expect(reason("2026-12-26T17:00:00Z")).toBe("too_late");
    expect(reason("2027-01-05T12:30:00Z")).toBe("too_far");
    expect(reason("2026-12-27T12:30:00Z")).toBe("ok");
  });
});

describe("the sentence that carries a promise", () => {
  const decided = decideCallTime({ dayOffset: 1, hour: 18, minute: 0 }, NOW);
  if (!decided.ok) throw new Error("the time should be accepted");
  const readback = decided.readback;

  it("is built by rule in the five languages a time can be worded in", () => {
    expect(promiseSentence("en", readback)).toBe("I will call you tomorrow at 6 in the evening.");
    expect(promiseSentence("te", readback)).toBe("నేను రేపు సాయంత్రం 6 గంటలకు ఫోన్ చేస్తాను.");
    expect(promiseSentence("ta", readback)).toContain("நாளை மாலை 6 மணிக்கு");
    expect(promiseSentence("kn", readback)).toContain("ನಾಳೆ ಸಂಜೆ 6 ಗಂಟೆಗೆ");
    for (const lang of ["hi", "te", "ta", "kn"] as const) {
      expect(promiseSentence(lang, readback)).not.toMatch(/[A-Za-z]/);
    }
  });

  it("follows who is promising in Hindi", () => {
    expect(promiseSentence("hi", readback, "male")).toBe("मैं कल शाम 6 बजे फ़ोन करूँगा।");
    expect(promiseSentence("hi", readback, "female")).toBe("मैं कल शाम 6 बजे फ़ोन करूँगी।");
  });

  it("knows which languages need Mayura instead", () => {
    expect(["en", "hi", "te", "ta", "kn"].every((lang) => madeByRule(lang as "en"))).toBe(true);
    expect(["ml", "mr", "bn", "gu", "pa", "od"].some((lang) => madeByRule(lang as "ml"))).toBe(false);
  });
});

describe("a promise in a calendar", () => {
  const file = calendarFile({
    id: "p-amma-1",
    at: at("2026-12-27T12:30:00Z"),
    title: "Call Amma",
    about: "Promised on Maa Calling. Booking slip No. 26-0412; keep it, please",
    now: NOW,
  });

  it("is one event at the promised time, twenty minutes long, with a reminder ten minutes before", () => {
    expect(file.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(file.trimEnd().endsWith("END:VCALENDAR")).toBe(true);
    expect(file.match(/BEGIN:VEVENT/g)).toHaveLength(1);
    expect(file).toContain("UID:p-amma-1@maa-calling\r\n");
    expect(file).toContain("DTSTART:20261227T123000Z\r\n");
    expect(file).toContain("DTEND:20261227T125000Z\r\n");
    expect(file).toContain("DTSTAMP:20261226T043000Z\r\n");
    expect(file).toContain("SUMMARY:Call Amma\r\n");
    expect(file).toContain("TRIGGER:-PT10M\r\n");
  });

  it("escapes what a calendar would read as its own punctuation", () => {
    expect(file).toContain("DESCRIPTION:Promised on Maa Calling. Booking slip No. 26-0412\\; keep it\\, please\r\n");
    expect(file.split("\r\n").every((line) => !/\n/.test(line))).toBe(true);
  });
});

describe("promises in the file store", () => {
  let dir: string;
  let store: FileStore;
  beforeEach(async () => {
    dir = await fs.mkdtemp(path.join(os.tmpdir(), "maa-slips-"));
    store = new FileStore(dir);
  });
  afterEach(async () => {
    await fs.rm(dir, { recursive: true, force: true });
  });

  it("shows a new promise as a slip on its own line only", async () => {
    const made = await store.addPromise("line-one-two", { byId: "karthik", toId: "amma", at: at("2026-12-27T12:30:00Z"), said: "x", replyId: "r-1", now: NOW });
    const mine = (await store.snapshot("line-one-two", NOW)).slips.find((slip) => slip.id === made.id);
    expect(mine).toMatchObject({ toId: "amma", byId: "karthik", status: "open", replyId: "r-1" });
    expect((await store.snapshot("another-line", NOW)).slips.some((slip) => slip.id === made.id)).toBe(false);
    expect(await store.findPromise("line-one-two", made.id)).toMatchObject({ id: made.id, said: "x" });
    expect(await store.findPromise("another-line", made.id)).toBeNull();
    expect(await store.findPromise(null, made.id)).toBeNull();
  });

  it("keeps one open slip per person: a newer promise replaces one still to come", async () => {
    const first = await store.addPromise("line-one-two", { byId: "karthik", toId: "amma", at: at("2026-12-27T12:30:00Z"), now: NOW });
    const other = await store.addPromise("line-one-two", { byId: "karthik", toId: "nanna", at: at("2026-12-27T13:30:00Z"), now: NOW });
    const second = await store.addPromise("line-one-two", { byId: "karthik", toId: "amma", at: at("2026-12-28T12:30:00Z"), now: new Date(NOW.getTime() + 1000) });
    const ids = (await store.snapshot("line-one-two", NOW)).slips.map((slip) => slip.id);
    expect(ids).toContain(second.id);
    expect(ids).toContain(other.id);
    expect(ids).not.toContain(first.id);
    expect(await store.findPromise("line-one-two", first.id)).toBeNull();
  });

  it("leaves a promise whose time has passed where it is", async () => {
    // Eight days back: no call of the sample family's falls near it.
    const old = await store.addPromise("line-one-two", { byId: "karthik", toId: "amma", at: at("2026-12-18T12:30:00Z"), now: at("2026-12-17T12:00:00Z") });
    await store.addPromise("line-one-two", { byId: "karthik", toId: "amma", at: at("2026-12-27T12:30:00Z"), now: NOW });
    const slips = (await store.snapshot("line-one-two", NOW)).slips;
    expect(slips.find((slip) => slip.id === old.id)?.status).toBe("missed");
  });
});

describe("promises in the hosted store", () => {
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

  it("replaces a promise still to come, then writes the new one under the line", async () => {
    const { store, sent } = fake(() => undefined);
    const made = await store.addPromise("line-one-two", { byId: "karthik", toId: "amma", at: at("2026-12-27T12:30:00Z"), replyId: "r-1", now: NOW });
    const [replace, write] = sent;
    expect(replace.method).toBe("PATCH");
    expect(replace.url).toContain("family_id=eq.line-one-two&to_member=eq.amma&status=eq.open&at=gt.2026-12-26T04%3A30%3A00.000Z");
    expect(replace.body).toEqual({ status: "cancelled" });
    expect(write.method).toBe("POST");
    expect(write.body).toMatchObject({ id: made.id, family_id: "line-one-two", by_member: "karthik", to_member: "amma", status: "open", reply_id: "r-1" });
  });

  it("still keeps the promise where the table has no place for the word that told her", async () => {
    const missing = new Response(JSON.stringify({ code: "PGRST204", message: "Could not find the 'reply_id' column of 'promises' in the schema cache" }), { status: 400 });
    const { store, sent } = fake((s) => (s.method === "POST" && "reply_id" in (s.body ?? {}) ? missing : undefined));
    await store.addPromise("line-one-two", { byId: "karthik", toId: "amma", at: at("2026-12-27T12:30:00Z"), replyId: "r-1", now: NOW });
    const writes = sent.filter((s) => s.method === "POST");
    expect(writes).toHaveLength(2);
    expect(writes[1].body).not.toHaveProperty("reply_id");
  });

  it("reads promises for the page by line, leaving out the replaced ones, and finds one only on its line", async () => {
    const row = { id: "p-amma-1", by_member: "karthik", to_member: "amma", at: "2026-12-27T12:30:00+00:00", said: "x", status: "open", word_id: null, created_at: NOW.toISOString(), reply_id: "r-1" };
    const { store, sent } = fake((s) => (s.url.includes("/promises?") ? new Response(JSON.stringify([row]), { status: 200 }) : undefined));
    const page = await store.snapshot("line-one-two", NOW);
    expect(sent.find((s) => s.url.includes("/promises?"))?.url).toContain("select=*&family_id=eq.line-one-two&status=neq.cancelled&order=at.desc");
    expect(page.slips.find((slip) => slip.id === "p-amma-1")).toMatchObject({ status: "open", replyId: "r-1" });
    expect(await store.findPromise("line-one-two", "p-amma-1")).toMatchObject({ toId: "amma" });
    expect(sent.at(-1)?.url).toContain("id=eq.p-amma-1&family_id=eq.line-one-two&status=neq.cancelled");
    expect(await store.findPromise(null, "p-amma-1")).toBeNull();
  });
});
