import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { family } from "../lib/fixtures/family";
import { checkExtraction, WORD_CARD_SCHEMA, wordCardPrompt } from "../lib/pipeline/wordCard";
import { FileStore } from "../lib/store/file";
import { needsOf, type NeedRecord } from "../lib/store/shared";

const five = (en: string) => ({ en, hi: en, te: en, ta: en, kn: en });
const reading = {
  translation: five("Nanna, the rice is finished."),
  ask_about: [five("a"), five("b"), five("c")],
  call_time: { mentioned: false, day_offset: 0, hour: 0, minute: 0 },
  remember: [],
};

describe("things she needs, in the reading", () => {
  it("asks the reading for them in the same call as her card", () => {
    expect(WORD_CARD_SCHEMA.required).toContain("needs");
    const amma = family.members.find((member) => member.id === "amma")!;
    const prompt = wordCardPrompt({ from: amma, to: family.you, transcript: "x", now: new Date() });
    expect(prompt.system).toContain("needs:");
    expect(prompt.system).toContain("A wish to be called or visited is not a need");
  });

  it("keeps up to three, and only those in all five languages", () => {
    const got = checkExtraction({
      ...reading,
      needs: [five("Rice"), { en: "Eye drops" }, five("Eye drops"), five("Milk"), five("Soap")],
    });
    expect(got.needs.map((need) => need.en)).toEqual(["Rice", "Eye drops", "Milk"]);
  });

  it("reads an older reading, made before needs were asked for, as having none", () => {
    expect(checkExtraction(reading).needs).toEqual([]);
    expect(checkExtraction({ ...reading, needs: "rice" }).needs).toEqual([]);
  });

  it("turns a word's needs into records that carry who and when", () => {
    const records = needsOf({
      id: "w-amma-1",
      fromId: "amma",
      arrivedAt: "2026-12-26T02:08:00.000Z",
      needs: [five("Rice"), five("Eye drops")],
    });
    expect(records.map((need) => need.id)).toEqual(["w-amma-1-n1", "w-amma-1-n2"]);
    expect(records[1]).toMatchObject({ fromId: "amma", wordId: "w-amma-1", createdAt: "2026-12-26T02:08:00.000Z" });
    expect(needsOf({ id: "w", fromId: "amma", arrivedAt: "2026-12-26T02:08:00.000Z" })).toEqual([]);
  });
});

describe("things she needs, kept and ticked", () => {
  let store: FileStore;
  const now = new Date("2026-12-26T06:00:00.000Z");
  const need = (id: string, at: string): NeedRecord => ({
    id,
    fromId: "amma",
    text: five(id),
    wordId: "w-1",
    createdAt: at,
  });

  beforeEach(() => {
    store = new FileStore(fs.mkdtempSync(path.join(os.tmpdir(), "maa-needs-")));
  });

  it("shows the sample family's own needs to a visitor", async () => {
    const snapshot = await store.snapshot(null, now);
    expect(snapshot.needs.map((item) => item.id)).toEqual(["n-sample-1", "n-sample-2"]);
    expect(snapshot.needs.every((item) => !item.doneAt)).toBe(true);
    expect("pastNeeds" in snapshot).toBe(false);
  });

  it("puts her newest word first, in the order she said things, and a tick moves nothing", async () => {
    const said = "2026-12-26T02:00:00.000Z";
    await store.addNeeds("line-a", [need("w-1-n1", said), need("w-1-n2", said)]);
    const before = (await store.snapshot("line-a", now)).needs.map((item) => item.id);
    expect(before).toEqual(["w-1-n1", "w-1-n2", "n-sample-1", "n-sample-2"]);
    expect(await store.markNeed("line-a", "w-1-n1", { done: true, byId: "karthik", at: now })).toBe(true);
    const after = await store.snapshot("line-a", now);
    expect(after.needs.map((item) => item.id)).toEqual(before);
    expect(after.needs[0]).toMatchObject({ doneBy: "karthik", doneAt: now.toISOString() });
  });

  it("when there are more than the page shows, drops what is done before what is still needed", async () => {
    const many = Array.from({ length: 9 }, (_, index) => need(`w-2-n${index + 1}`, `2026-12-26T03:00:0${index}.000Z`));
    await store.addNeeds("line-a", many);
    await store.markNeed("line-a", "w-2-n9", { done: true, byId: "karthik", at: now });
    const ids = (await store.snapshot("line-a", now)).needs.map((item) => item.id);
    expect(ids).toHaveLength(8);
    expect(ids).not.toContain("w-2-n9");
    expect(ids).toContain("w-2-n1");
  });

  it("can untick, and says no for a need that is not on the line", async () => {
    await store.addNeeds("line-a", [need("rice", "2026-12-26T02:00:00.000Z")]);
    await store.markNeed("line-a", "rice", { done: true, byId: "karthik", at: now });
    await store.markNeed("line-a", "rice", { done: false, byId: "karthik" });
    expect((await store.snapshot("line-a", now)).needs.find((item) => item.id === "rice")?.doneAt).toBeUndefined();
    expect(await store.markNeed("line-a", "nothing", { done: true, byId: "karthik" })).toBe(false);
    expect(await store.markNeed("line-b", "rice", { done: true, byId: "karthik" })).toBe(false);
  });

  it("keeps a sample need on the visitor's own line the first time it is ticked", async () => {
    const sample = family.pastNeeds![0];
    const seed: NeedRecord = { id: sample.id, fromId: sample.fromId, text: sample.text, createdAt: now.toISOString() };
    expect(await store.markNeed("line-a", sample.id, { done: true, byId: "karthik", at: now, seed })).toBe(true);
    const mine = await store.snapshot("line-a", now);
    expect(mine.needs.filter((item) => item.id === sample.id)).toHaveLength(1);
    expect(mine.needs.find((item) => item.id === sample.id)?.doneAt).toBe(now.toISOString());
    // Another visitor's sample family is untouched.
    const other = await store.snapshot("line-b", now);
    expect(other.needs.find((item) => item.id === sample.id)?.doneAt).toBeUndefined();
  });

  it("drops a need from the page a week after it was taken care of", async () => {
    await store.addNeeds("line-a", [need("rice", "2026-12-10T02:00:00.000Z")]);
    await store.markNeed("line-a", "rice", { done: true, byId: "karthik", at: new Date("2026-12-12T02:00:00.000Z") });
    expect((await store.snapshot("line-a", now)).needs.some((item) => item.id === "rice")).toBe(false);
  });
});
