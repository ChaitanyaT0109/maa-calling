import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { periodNow, postmarkFor, receivedLabel } from "../lib/domain/when";
import { getStrings } from "../lib/i18n";
import { family, memberById } from "../lib/fixtures/family";
import { MOCK_READING, processWord, shapeOf } from "../lib/pipeline/processWord";
import {
  buildWordRecord,
  checkExtraction,
  moodLabel,
  WORD_CARD_SCHEMA_NAME,
  type WordCardExtraction,
} from "../lib/pipeline/wordCard";
import { backupFixture } from "../lib/sarvam/chat";
import { chatCost } from "../lib/sarvam/prices";
import { clearFixtures, setChatFixture, silentWav } from "../lib/sarvam/mock";
import { FileStore } from "../lib/store/file";

const amma = memberById("amma");

// Friday 25 Dec 2026, 10:00 in India.
const NOW = new Date("2026-12-25T04:30:00Z");

const reading: WordCardExtraction = {
  translation: { en: "Nanna, call me on Sunday at six.", hi: "h", te: "model's Telugu", ta: "t", kn: "k" },
  ask_about: [
    { en: "The exams", hi: "h", te: "t", ta: "t", kn: "k" },
    { en: "Sankranti plans", hi: "h", te: "t", ta: "t", kn: "k" },
    { en: "The ariselu", hi: "h", te: "t", ta: "t", kn: "k" },
  ],
  call_time: { mentioned: true, day_offset: 2, hour: 18, minute: 0 },
  remember: ["Wants a call on Sunday"],
  needs: [],
};

function build(overrides: Partial<Parameters<typeof buildWordRecord>[0]> = {}) {
  return buildWordRecord({
    id: "w-amma-test",
    from: amma,
    to: family.you,
    transcript: "నాన్నా, ఆదివారం సాయంత్రం ఆరు గంటలకు ఫోన్ చెయ్యి.",
    durationSec: 6.4,
    extraction: reading,
    urgentProbability: 0.03,
    moodScore: 2.9,
    now: NOW,
    ...overrides,
  });
}

describe("her words and the reading in her own language", () => {
  it("left on the dial, the reading in her language is exactly what she said", () => {
    const card = build();
    expect(card.translation.te).toBe(card.original);
    expect(card.translation.en).toBe(reading.translation.en);
  });

  it("told to the operator, the reading in her language is her message put together, and her lines stay whole", () => {
    const said = "This message is for Karthik. At six in the evening. Yes, that is right. No, nothing else.";
    const card = build({ transcript: said, spoken: "en", via: "operator" });
    expect(card.original).toBe(said);
    expect(card.translation.en).toBe(reading.translation.en);
    expect(card.via).toBe("operator");
  });

  it("the dial in English still keeps her own words as the English reading", () => {
    const said = "Karthik, call me on Sunday.";
    expect(build({ transcript: said, spoken: "en" }).translation.en).toBe(said);
  });
});

describe("wording of time", () => {
  it("says today, with the time of day, in each language", () => {
    const label = receivedLabel(new Date("2026-12-25T04:10:00Z"), NOW);
    expect(label.en).toBe("Today, 9:40 AM");
    expect(label.hi).toBe("आज, सुबह 9:40");
    expect(label.te).toBe("ఈ రోజు, ఉదయం 9:40");
  });

  it("says yesterday across India's midnight, not UTC's", () => {
    // 11:50 PM on the 24th in India is still the 24th at 18:20 UTC.
    const label = receivedLabel(new Date("2026-12-24T18:20:00Z"), NOW);
    expect(label.en).toBe("Yesterday, 11:50 PM");
  });

  it("greets by India's time of day", () => {
    expect(periodNow(NOW)).toBe("morning");
    // 6:30 PM in India is 1 PM UTC.
    const evening = periodNow(new Date("2026-12-25T13:00:00Z"));
    expect(evening).toBe("evening");
    expect(getStrings("en").family.greeting("Karthik", "morning")).toBe("Good morning, Karthik.");
    expect(getStrings("te").family.greeting("కార్తీక్", evening)).toBe("శుభ సాయంత్రం, కార్తీక్.");
  });

  it("stamps the place and the day", () => {
    expect(postmarkFor("Guntur", NOW)).toEqual({ place: "GUNTUR", date: "25 DEC 2026" });
  });
});

describe("building a card", () => {
  it("keeps her own words in her own language, whatever the model wrote", () => {
    const record = build();
    expect(record.translation.te).toBe(record.original);
    expect(record.translation.en).toBe("Nanna, call me on Sunday at six.");
  });

  it("puts a call time on the card only when the rules accept it", () => {
    expect(build().bestTime?.en).toBe("Sunday at 6 in the evening");
    const tooLate = build({
      extraction: { ...reading, call_time: { mentioned: true, day_offset: 1, hour: 23, minute: 30 } },
    });
    expect(tooLate.bestTime).toBeUndefined();
    const none = build({
      extraction: { ...reading, call_time: { mentioned: false, day_offset: 0, hour: 0, minute: 0 } },
    });
    expect(none.bestTime).toBeUndefined();
  });

  it("lets the rules, not the model, decide urgency", () => {
    expect(build().urgency).toEqual({ level: "normal", probability: 0.03 });
    expect(build({ urgentProbability: 0.82 }).urgency.level).toBe("alert_now");
    // An emergency word alerts even when the probability is low.
    expect(build({ transcript: "ఛాతీ నొప్పిగా ఉంది", urgentProbability: 0.1 }).urgency.level).toBe("alert_now");
  });

  it("words the mood from the score", () => {
    expect(moodLabel(2.9).en).toBe("Warm");
    expect(moodLabel(undefined).en).toBe("Calm");
    expect(moodLabel(9).en).toBe("Happy");
  });

  it("rejects a reading that is missing a language", () => {
    const broken = { ...reading, translation: { ...reading.translation, kn: "" } };
    expect(() => checkExtraction(broken)).toThrow();
    expect(() => checkExtraction(null)).toThrow();
  });
});

describe("the whole path, in mock mode", () => {
  afterEach(() => clearFixtures());

  it("turns a clip into a card without spending anything", async () => {
    const record = await processWord({
      audio: silentWav(),
      mime: "audio/wav;codecs=1",
      seconds: 4,
      from: amma,
      to: family.you,
      now: NOW,
    });
    expect(record.fromId).toBe("amma");
    expect(record.askAbout).toHaveLength(3);
    expect(record.translation.te).toBe(record.original);
    expect(record.audioType).toBe("audio/wav");
    expect(record.postmark.place).toBe("GUNTUR");
  });
});

describe("the second reader, in mock mode", () => {
  afterEach(() => clearFixtures());
  const clip = () => ({ audio: silentWav(), mime: "audio/wav", seconds: 4, from: amma, to: family.you, now: NOW });
  const unusable = { translation: { en: "only English" } };

  it("is not asked when Sarvam 105B's reading can be used", async () => {
    setChatFixture(backupFixture(WORD_CARD_SCHEMA_NAME), unusable);
    const record = await processWord(clip());
    expect(record.readBy).toBeUndefined();
    expect(record.askAbout).toHaveLength(3);
  });

  it("reads her message when Sarvam 105B's reading cannot be used, and the card says so", async () => {
    setChatFixture(WORD_CARD_SCHEMA_NAME, unusable);
    setChatFixture(backupFixture(WORD_CARD_SCHEMA_NAME), MOCK_READING);
    const record = await processWord(clip());
    expect(record.readBy).toBe("backup");
    expect(record.askAbout).toHaveLength(3);
    expect(record.translation.te).toBe(record.original);
  });

  it("when neither reading can be used, the message is refused, never made up", async () => {
    setChatFixture(WORD_CARD_SCHEMA_NAME, unusable);
    await expect(processWord(clip())).rejects.toThrow();
  });

  it("costs more per token than Sarvam 105B, and is priced as such", () => {
    expect(chatCost(1_000_000, 0, true)).toBe(35);
    expect(chatCost(0, 1_000_000, true)).toBe(90);
    expect(chatCost(1_000_000, 1_000_000)).toBe(35);
  });
});

describe("what the server logs of an unusable reading", () => {
  it("is its shape and never its words", () => {
    const logged = shapeOf({ translation: { en: "My knee hurts, call me." }, ask_about: [{ en: "The knee" }], call_time: { hour: 18 } });
    expect(logged).toBe("{translation: {en: text(23)}, ask_about: [{en: text(8)}], call_time: {hour: number}}");
    expect(logged).not.toContain("knee");
  });
});

describe("detecting the language, in mock mode", () => {
  afterEach(() => clearFixtures());

  it("marks the card with the language that was heard, not the page's", async () => {
    // The mock hears Telugu. Asked to detect, the card must say Telugu.
    const detected = await processWord({
      audio: silentWav(),
      mime: "audio/wav",
      seconds: 4,
      from: amma,
      to: family.you,
      spoken: "detect",
      now: NOW,
    });
    expect(detected.spokenLang).toBe("te");
    expect(detected.translation.te).toBe(detected.original);

    // Told the language, it is trusted.
    const told = await processWord({
      audio: silentWav(),
      mime: "audio/wav",
      seconds: 4,
      from: amma,
      to: family.you,
      spoken: "hi",
      now: NOW,
    });
    expect(told.spokenLang).toBe("hi");
  });
});

describe("deleting what is kept, in files", () => {
  const DAY = 24 * 60 * 60 * 1000;
  const exists = (file: string) => fs.access(file).then(() => true, () => false);

  async function fill(store: FileStore, line: string, at: Date, id: string) {
    await store.addWord(line, { ...build({ id, audioType: "audio/wav" }), arrivedAt: at.toISOString() }, silentWav());
    await store.addPaperPhoto(line, id, new Uint8Array([1, 2, 3]), "image/jpeg");
    await store.recordCall(line, { withId: "amma", minutes: 5, at });
    const reply = await store.addReply(line, { toId: "amma", text: "hello", spoken: "hello", at }, silentWav());
    await store.addPromise(line, { byId: "you", toId: "amma", at: new Date(at.getTime() + DAY), now: at });
    await store.addNeeds(line, [{ id: `n-${id}`, fromId: "amma", text: { en: "x", hi: "x", te: "x", ta: "x", kn: "x" }, createdAt: at.toISOString() }]);
    return reply;
  }

  it("a purged line keeps nothing, and the line beside it keeps everything", async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), "maa-purge-"));
    try {
      const store = new FileStore(dir);
      const gone = "f-0123456789abcdef01234567";
      const reply = await fill(store, gone, NOW, "w-one");
      await fill(store, "f-fedcba987654321076543210", NOW, "w-two");
      expect(await exists(path.join(dir, "audio", gone, "w-one.wav"))).toBe(true);
      expect(await exists(path.join(dir, "papers", gone, "w-one.jpg"))).toBe(true);

      await store.purgeLine(gone);

      expect(await store.latest(gone)).toBeNull();
      expect(await store.findWord(gone, "w-one")).toBeNull();
      expect(await store.findReply(gone, reply.id)).toBeNull();
      expect(await store.audio(gone, "w-one")).toBeNull();
      expect(await exists(path.join(dir, "audio", gone))).toBe(false);
      expect(await exists(path.join(dir, "papers", gone))).toBe(false);
      const kept = JSON.parse(await fs.readFile(path.join(dir, "family.json"), "utf8")) as { lines: Record<string, unknown> };
      expect(Object.keys(kept.lines)).toEqual(["f-fedcba987654321076543210"]);
      expect(await store.findWord("f-fedcba987654321076543210", "w-two")).not.toBeNull();
      expect(await store.audio("f-fedcba987654321076543210", "w-two")).not.toBeNull();
      await expect(store.purgeLine(" ")).rejects.toThrow();
    } finally {
      await fs.rm(dir, { recursive: true, force: true });
    }
  });

  it("clears a sample line's old things with their files, keeps its new ones, and never a family's", async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), "maa-clear-"));
    try {
      const store = new FileStore(dir);
      const old = new Date(NOW.getTime() - 31 * DAY);
      const recent = new Date(NOW.getTime() - 29 * DAY);
      const family = "f-0123456789abcdef01234567";
      const oldReply = await fill(store, "visitor-line", old, "w-old");
      await fill(store, "visitor-line", recent, "w-new");
      await fill(store, family, old, "w-family");

      const cleared = await store.clearOldSampleData(new Date(NOW.getTime() - 30 * DAY));

      // A word, a call, a reply, a promise and a need, all from the old visit.
      expect(cleared).toBe(5);
      expect(await store.findWord("visitor-line", "w-old")).toBeNull();
      expect(await store.findReply("visitor-line", oldReply.id)).toBeNull();
      expect(await exists(path.join(dir, "audio", "visitor-line", "w-old.wav"))).toBe(false);
      expect(await exists(path.join(dir, "papers", "visitor-line", "w-old.jpg"))).toBe(false);
      expect(await exists(path.join(dir, "audio", "visitor-line", "replies", `${oldReply.id}.wav`))).toBe(false);
      expect(await store.findWord("visitor-line", "w-new")).not.toBeNull();
      expect(await exists(path.join(dir, "audio", "visitor-line", "w-new.wav"))).toBe(true);
      // The family's are just as old, and all still there.
      expect(await store.findWord(family, "w-family")).not.toBeNull();
      expect(await exists(path.join(dir, "audio", family, "w-family.wav"))).toBe(true);
      expect(await exists(path.join(dir, "papers", family, "w-family.jpg"))).toBe(true);
      // A second run finds nothing left to clear.
      expect(await store.clearOldSampleData(new Date(NOW.getTime() - 30 * DAY))).toBe(0);
    } finally {
      await fs.rm(dir, { recursive: true, force: true });
    }
  });
});

describe("the store", () => {
  it("lays new words and real calls over the sample family", async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), "maa-store-"));
    try {
      const store = new FileStore(dir);
      const before = await store.snapshot("ours", NOW);
      expect(await store.latest("ours")).toBeNull();

      const record = build({ audioType: "audio/wav" });
      await store.addWord("ours", record, silentWav());
      await store.recordCall("ours", { withId: "nanna", minutes: 15, at: NOW });

      const after = await store.snapshot("ours", NOW);
      expect(after.words[0].id).toBe("w-amma-test");
      expect(after.words[0].received.en).toBe("Today, 10:00 AM");
      expect(after.words[0].audioUrl).toBe("/api/words/w-amma-test/audio");
      expect(after.words).toHaveLength(before.words.length + 1);
      expect(after.week.realCalls).toBe(before.week.realCalls + 1);
      expect(after.week.minutesTogether).toBe(before.week.minutesTogether + 15);
      expect(after.bonds.find((bond) => bond.memberId === "nanna")?.daysSince).toBe(0);
      expect(await store.latest("ours")).toEqual({ id: "w-amma-test", fromId: "amma" });
      const clip = await store.audio("ours", "w-amma-test");
      expect(clip?.type).toBe("audio/wav");
      expect(clip && "data" in clip && clip.data.byteLength).toBe(silentWav().byteLength);
      expect(await store.audio("ours", "nobody")).toBeNull();
      expect(await store.wordsSince("ours", new Date(NOW.getTime() - 60_000))).toBe(1);
      expect(await store.wordsSince("ours", new Date(NOW.getTime() + 60_000))).toBe(0);
    } finally {
      await fs.rm(dir, { recursive: true, force: true });
    }
  });

  it("keeps a reply and its reading until she has heard it", async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), "maa-store-"));
    try {
      const store = new FileStore(dir);
      const spoken = await store.addReply(
        "ours",
        { toId: "amma", text: "Exams went well.", spoken: "పరీక్షలు బాగా జరిగాయి.", at: NOW },
        silentWav(),
      );
      const written = await store.addReply("ours", {
        toId: "amma",
        text: "Will call on Sunday.",
        spoken: "ఆదివారం ఫోన్ చేస్తాను.",
        at: new Date(NOW.getTime() + 60_000),
      });
      await store.addReply("ours", { toId: "nanna", text: "Hello.", spoken: "నమస్కారం.", at: NOW });

      // Hers only, oldest first, and it knows which one can be played.
      const waiting = await store.waitingReplies("ours", "amma");
      expect(waiting.map((reply) => [reply.id, reply.hasVoice])).toEqual([
        [spoken.id, true],
        [written.id, false],
      ]);
      const voice = await store.replyVoice("ours", spoken.id);
      expect(voice && "data" in voice && voice.data.byteLength).toBe(silentWav().byteLength);
      expect(await store.replyVoice("ours", written.id)).toBeNull();

      // Another line, and a visitor with none, cannot list, hear or mark it.
      for (const line of ["theirs", null]) {
        expect(await store.waitingReplies(line, "amma")).toEqual([]);
        expect(await store.replyVoice(line, spoken.id)).toBeNull();
        expect(await store.markReplyHeard(line, spoken.id)).toBe(false);
      }

      // A reply that had no reading can be given one later.
      expect(await store.findReply("ours", written.id)).toMatchObject({ spoken: "ఆదివారం ఫోన్ చేస్తాను." });
      expect(await store.findReply("theirs", written.id)).toBeNull();
      await store.saveReplyVoice("ours", written.id, silentWav());
      expect(await store.replyVoice("ours", written.id)).not.toBeNull();
      expect((await store.waitingReplies("ours", "amma")).every((reply) => reply.hasVoice)).toBe(true);

      expect(await store.markReplyHeard("ours", spoken.id)).toBe(true);
      expect((await store.waitingReplies("ours", "amma")).map((reply) => reply.id)).toEqual([written.id]);
      expect(await store.markReplyHeard("ours", "r-nobody")).toBe(false);
    } finally {
      await fs.rm(dir, { recursive: true, force: true });
    }
  });

  it("keeps each line to itself", async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), "maa-store-"));
    try {
      const store = new FileStore(dir);
      const sample = await store.snapshot(null, NOW);
      await store.addWord("ours", build({ audioType: "audio/wav" }), silentWav());
      await store.recordCall("ours", { withId: "amma", minutes: 5, at: NOW });

      // Another line, and a visitor with no line, see the sample family alone.
      for (const line of ["theirs", null]) {
        const seen = await store.snapshot(line, NOW);
        expect(seen.words).toHaveLength(sample.words.length);
        expect(seen.week.realCalls).toBe(sample.week.realCalls);
        expect(await store.latest(line)).toBeNull();
        // Knowing a word's id is not enough to hear it.
        expect(await store.audio(line, "w-amma-test")).toBeNull();
      }
    } finally {
      await fs.rm(dir, { recursive: true, force: true });
    }
  });
});
