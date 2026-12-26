/**
 * Stage 6: the operator who talks back. What is tested here is everything
 * around the talk: how many minutes she may talk, that every talk is written
 * down before it starts, and that her side of a talk becomes the usual card.
 */
import { afterEach, describe, expect, it } from "vitest";
import { KEPT_RATE, wavFromPcm16 } from "../lib/audio/pcm";
import { wavSeconds } from "../lib/audio/wav";
import { family } from "../lib/fixtures/family";
import { countTalk, lineMark, mayTalk, talksToday, wasStarted } from "../lib/operator/budget";
import { OPERATOR_LANGS, operatorConfig, operatorMode, operatorRules } from "../lib/operator/config";
import { readSaid } from "../lib/pipeline/processWord";
import { wordCardPrompt } from "../lib/pipeline/wordCard";
import { decideTalk, minutesUsed, OPERATOR_RULES, splitTalk } from "../lib/rules/operator";
import { BudgetError, Ledger, MemoryStore } from "../lib/sarvam/ledger";
import { LocalMeter } from "../lib/sarvam/meter";

const limits = { startBalance: 1076, floor: 500, dailyCap: 60 };
const NOW = new Date("2026-12-26T08:00:00.000Z");
const meterAt = (now = NOW, own = limits) => new LocalMeter(new Ledger(new MemoryStore(), own, () => now));
const amma = family.members.find((member) => member.id === "amma")!;

describe("how much the operator may talk", () => {
  const ten = { ...OPERATOR_RULES, minutesPerDay: 10 };

  it("lets a talk start while the day's minutes last", () => {
    expect(decideTalk([], "a")).toEqual({ ok: true });
    const four = ["b", "c", "d", "e"].map((line) => ({ line, minutes: 2 }));
    expect(decideTalk(four, "a", ten)).toEqual({ ok: true });
    expect(minutesUsed(four)).toBe(8);
  });

  it("rests once another talk would pass the day's minutes", () => {
    const five = ["b", "c", "d", "e", "f"].map((line) => ({ line, minutes: 2 }));
    expect(decideTalk(five, "a", ten)).toEqual({ ok: false, why: "resting" });
    expect(decideTalk([], "a", { ...OPERATOR_RULES, minutesPerDay: 0 })).toEqual({ ok: false, why: "resting" });
    expect(decideTalk([{ line: "b", minutes: 2 }], "a", { ...OPERATOR_RULES, minutesPerDay: 3 })).toEqual({ ok: false, why: "resting" });
  });

  it("is three talks a day as the site is set", () => {
    expect(OPERATOR_RULES).toMatchObject({ minutesPerDay: 6, talkMinutes: 2, talksPerLine: 1 });
    const three = ["b", "c", "d"].map((line) => ({ line, minutes: 2 }));
    expect(decideTalk(three.slice(0, 2), "a")).toEqual({ ok: true });
    expect(decideTalk(three, "a")).toEqual({ ok: false, why: "resting" });
  });

  it("gives one line one talk a day", () => {
    expect(decideTalk([{ line: "a", minutes: 2 }], "a")).toEqual({ ok: false, why: "had_one" });
    expect(decideTalk([{ line: "a", minutes: 2 }], "b")).toEqual({ ok: true });
  });
});

describe("the operator's minutes in the ledger", () => {
  it("writes a talk down at its full length, under a hash of the line", async () => {
    const meter = meterAt();
    await countTalk(meter, "our-private-line", "ref_ABC-123", OPERATOR_RULES);
    const [entry] = await meter.today("voice_agent");
    expect(entry).toMatchObject({ product: "voice_agent", units: 120, unit: "seconds", credits: 7 });
    expect(entry.note).toBe(`operator talk|${lineMark("our-private-line")}|ref_ABC-123`);
    expect(entry.note).not.toContain("our-private-line");
    expect(await talksToday(meter)).toEqual([{ line: lineMark("our-private-line"), minutes: 2, ref: "ref_ABC-123" }]);
  });

  it("counts three talks, then rests, and starts again the next day", async () => {
    const store = new MemoryStore();
    const today = new LocalMeter(new Ledger(store, limits, () => NOW));
    for (const line of ["a", "b"]) await countTalk(today, line, `r-${line}`, OPERATOR_RULES);
    expect(await mayTalk(today, "c", OPERATOR_RULES)).toEqual({ ok: true, used: 4 });
    expect(await mayTalk(today, "a", OPERATOR_RULES)).toEqual({ ok: false, why: "had_one", used: 4 });
    await countTalk(today, "c", "r-c", OPERATOR_RULES);
    expect(await mayTalk(today, "d", OPERATOR_RULES)).toEqual({ ok: false, why: "resting", used: 6 });
    const tomorrow = new LocalMeter(new Ledger(store, limits, () => new Date("2026-12-27T08:00:00.000Z")));
    expect(await mayTalk(tomorrow, "d", OPERATOR_RULES)).toEqual({ ok: true, used: 0 });
  });

  it("does not count other voice agent charges as talks", async () => {
    const meter = meterAt();
    await meter.charge({ product: "voice_agent", units: 1, unit: "runs", credits: 2, note: "operator test run in Indus" });
    expect(await talksToday(meter)).toEqual([]);
  });

  it("knows a talk it started, on the line it was started on, and no other", async () => {
    const meter = meterAt();
    await countTalk(meter, "a", "ref-1", OPERATOR_RULES);
    expect(await wasStarted(meter, "a", "ref-1")).toBe(true);
    expect(await wasStarted(meter, "b", "ref-1")).toBe(false);
    expect(await wasStarted(meter, "a", "ref-2")).toBe(false);
  });

  it("is held by the same credit limits as everything else", async () => {
    const tight = meterAt(NOW, { ...limits, dailyCap: 5 });
    await expect(tight.guard(7)).rejects.toBeInstanceOf(BudgetError);
    await expect(meterAt().guard(7)).resolves.toBeUndefined();
  });
});

describe("where the operator is set up", () => {
  const keep = { ...process.env };
  afterEach(() => {
    process.env = { ...keep };
  });

  it("is off until all four settings are there, and free in mock mode", () => {
    delete process.env.SARVAM_MOCK;
    for (const name of ["SARVAM_AGENT_KEY", "SARVAM_AGENT_ORG", "SARVAM_AGENT_WORKSPACE", "SARVAM_AGENT_APP"]) delete process.env[name];
    expect(operatorConfig()).toBeNull();
    expect(operatorMode()).toBe("off");
    Object.assign(process.env, { SARVAM_AGENT_KEY: "k", SARVAM_AGENT_ORG: "o", SARVAM_AGENT_WORKSPACE: "w" });
    expect(operatorMode()).toBe("off");
    process.env.SARVAM_AGENT_APP = "a";
    expect(operatorConfig()).toEqual({ key: "k", org: "o", workspace: "w", app: "a" });
    expect(operatorMode()).toBe("live");
    process.env.SARVAM_MOCK = "1";
    expect(operatorMode()).toBe("mock");
  });

  it("takes the day's minutes from the settings, six when unset", () => {
    delete process.env.OPERATOR_MINUTES_PER_DAY;
    expect(operatorRules().minutesPerDay).toBe(6);
    process.env.OPERATOR_MINUTES_PER_DAY = "4";
    expect(operatorRules()).toMatchObject({ minutesPerDay: 4, talkMinutes: 2 });
    process.env.OPERATOR_MINUTES_PER_DAY = "nonsense";
    expect(operatorRules().minutesPerDay).toBe(6);
  });

  it("speaks the five languages the agent was built for", () => {
    expect(Object.keys(OPERATOR_LANGS).sort()).toEqual(["en", "hi", "kn", "ta", "te"]);
  });
});

describe("her side of a talk", () => {
  const lines = [
    { role: "operator", text: "Who would you like to leave word for?" },
    { role: "you", text: "  For Karthik.  " },
    { role: "operator", text: "" },
    { role: "you", text: "Tell him to call\non Sunday evening." },
    { role: "operator", text: "Sunday evening. Is that right?" },
  ];

  it("keeps her lines word for word and the operator's apart", () => {
    expect(splitTalk(lines)).toEqual({
      said: "For Karthik. Tell him to call on Sunday evening.",
      asked: ["Who would you like to leave word for?", "Sunday evening. Is that right?"],
    });
    expect(splitTalk([{ role: "operator", text: "Hello?" }]).said).toBe("");
  });

  it("shows the reading the operator's lines as context, never as hers", () => {
    const { asked, said } = splitTalk(lines);
    const prompt = wordCardPrompt({ from: amma, to: family.you, transcript: said, now: NOW, operatorAsked: asked });
    expect(prompt.user).toContain("Transcript:\nFor Karthik. Tell him to call on Sunday evening.");
    expect(prompt.user).toContain("It is not the speaker's words");
    expect(prompt.user).toContain("- Sunday evening. Is that right?");
    expect(wordCardPrompt({ from: amma, to: family.you, transcript: said, now: NOW }).user).not.toContain("telephone operator");
  });

  it("becomes the usual card, marked as told to the operator", async () => {
    process.env.SARVAM_MOCK = "1";
    const { asked, said } = splitTalk(lines);
    const card = await readSaid({ id: "w-amma-tref1", transcript: said, spoken: "en", from: amma, to: family.you, now: NOW, durationSec: 80, operatorAsked: asked });
    expect(card).toMatchObject({ id: "w-amma-tref1", via: "operator", original: said, durationSec: 80, fromId: "amma" });
    expect(card.audioType).toBeUndefined();
    expect(card.askAbout.length).toBeGreaterThan(0);
    // A word from the dial carries no such mark.
    const dial = await readSaid({ transcript: said, spoken: "en", from: amma, to: family.you, now: NOW, durationSec: 5 });
    expect(dial.via).toBeUndefined();
    delete process.env.SARVAM_MOCK;
  });
});

describe("her voice from a talk", () => {
  it("is kept as a telephone-quality clip of the right length", () => {
    // Two seconds of 16 kHz sound, handed over in 20 ms pieces as the microphone does.
    const piece = new Uint8Array(640);
    new DataView(piece.buffer).setInt16(0, 1000, true);
    new DataView(piece.buffer).setInt16(2, 3000, true);
    const wav = wavFromPcm16(Array.from({ length: 100 }, () => piece), 16000);
    expect(String.fromCharCode(...wav.slice(0, 4))).toBe("RIFF");
    expect(new DataView(wav.buffer).getUint32(24, true)).toBe(KEPT_RATE);
    expect(wav.length).toBe(44 + 2 * KEPT_RATE * 2);
    expect(wavSeconds(wav)).toBeCloseTo(2, 1);
    // Neighbouring samples are averaged, not dropped.
    expect(new DataView(wav.buffer).getInt16(44, true)).toBe(2000);
  });

  it("fits two minutes well inside one request", () => {
    const second = new Uint8Array(32000);
    expect(wavFromPcm16(Array.from({ length: 120 }, () => second), 16000).length).toBeLessThan(2 * 1024 * 1024);
  });

  it("makes an empty clip from nothing, and ignores a stray last byte", () => {
    expect(wavFromPcm16([], 16000).length).toBe(44);
    expect(wavFromPcm16([new Uint8Array(5)], 16000).length).toBe(44 + 2);
  });
});
