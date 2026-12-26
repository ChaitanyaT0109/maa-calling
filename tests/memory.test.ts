/**
 * Stage 5: what she said in earlier messages goes into the reading of a new
 * one, and the card may remember one of them. Rules pick the facts and
 * check what the reading chose.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { family } from "../lib/fixtures/family";
import {
  buildWordRecord,
  checkExtraction,
  misplacedLanguages,
  WORD_CARD_SCHEMA,
  wordCardPrompt,
  type WordCardExtraction,
} from "../lib/pipeline/wordCard";
import { agoLabel, factsToOffer, inHerWords, MEMORY_RULES, sameSubject } from "../lib/rules/memory";
import { FileStore } from "../lib/store/file";
import { factsIn } from "../lib/store/shared";
import { Supabase } from "../lib/supabase/rest";
import type { WordRecord } from "../lib/pipeline/wordCard";
import { SupabaseStore } from "../lib/store/supabase";

const NOW = new Date("2026-12-26T06:00:00.000Z");
const daysAgo = (days: number) => new Date(NOW.getTime() - days * 24 * 60 * 60 * 1000).toISOString();
const amma = family.members.find((member) => member.id === "amma")!;
const topic = {
  en: "The knee pain from two weeks ago",
  hi: "दो हफ़्ते पहले का घुटने का दर्द",
  te: "రెండు వారాల క్రితం మోకాలి నొప్పి",
  ta: "இரண்டு வாரங்களுக்கு முன் இருந்த முழங்கால் வலி",
  kn: "ಎರಡು ವಾರಗಳ ಹಿಂದಿನ ಮೊಣಕಾಲು ನೋವು",
};
const reading: WordCardExtraction = {
  translation: {
    en: "Nanna, call me on Sunday evening.",
    hi: "बेटा, रविवार शाम को फ़ोन करना।",
    te: "నాన్నా, ఆదివారం సాయంత్రం ఫోన్ చెయ్యి.",
    ta: "கண்ணா, ஞாயிற்றுக்கிழமை மாலை ஃபோன் பண்ணு.",
    kn: "ಕಂದಾ, ಭಾನುವಾರ ಸಂಜೆ ಫೋನ್ ಮಾಡು.",
  },
  ask_about: ["How the week has been", "What was cooked at home", "News from the neighbours"].map((en) => ({
    en,
    hi: "हफ़्ता कैसा रहा",
    te: "ఈ వారం ఎలా గడిచింది",
    ta: "இந்த வாரம் எப்படி இருந்தது",
    kn: "ಈ ವಾರ ಹೇಗಿತ್ತು",
  })),
  call_time: { mentioned: false, day_offset: 0, hour: 0, minute: 0 },
  remember: ["Wants a call on Sunday"],
  needs: [],
};
const build = (extraction: WordCardExtraction, earlier = factsToOffer([{ text: "Her knee was hurting", at: daysAgo(14) }], NOW)) =>
  buildWordRecord({ id: "w-amma-2", from: amma, to: family.you, transcript: "x", durationSec: 5, extraction, now: NOW, earlier });

describe("which earlier facts a reading is shown", () => {
  it("offers recent ones, newest first, each once, five at most", () => {
    const offered = factsToOffer(
      [
        { text: "Knee was hurting", at: daysAgo(14) },
        { text: "Going to the temple on Friday", at: daysAgo(2) },
        { text: "knee was hurting", at: daysAgo(20) },
        { text: "Old news", at: daysAgo(MEMORY_RULES.days + 1) },
        { text: "  ", at: daysAgo(1) },
        { text: "Said after now", at: new Date(NOW.getTime() + 1000).toISOString() },
        ...[3, 4, 5, 6, 7].map((days) => ({ text: `Fact ${days}`, at: daysAgo(days) })),
      ],
      NOW,
    );
    expect(offered.map((fact) => fact.text)).toEqual(["Going to the temple on Friday", "Fact 3", "Fact 4", "Fact 5", "Fact 6"]);
    expect(offered[0].daysAgo).toBe(2);
  });

  it("says how long ago in plain words", () => {
    expect([0, 1, 5, 14, 26].map(agoLabel)).toEqual(["earlier today", "yesterday", "5 days ago", "about 2 weeks ago", "about 4 weeks ago"]);
  });

  it("takes the facts her word records noted, with when she said them", () => {
    expect(factsIn([{ arrivedAt: daysAgo(3), remember: ["A", "B"] }, { arrivedAt: daysAgo(1) }])).toEqual([
      { text: "A", at: daysAgo(3) },
      { text: "B", at: daysAgo(3) },
    ]);
  });
});

describe("the reading, with her earlier facts beside it", () => {
  it("lists them under the transcript, numbered, and only when there are some", () => {
    const earlier = factsToOffer([{ text: "Her knee was hurting", at: daysAgo(14) }], NOW);
    const withFacts = wordCardPrompt({ from: amma, to: family.you, transcript: "x", now: NOW, earlier });
    expect(withFacts.user).toContain("1. (about 2 weeks ago) Her knee was hurting");
    expect(withFacts.system).toContain("earlier:");
    expect(wordCardPrompt({ from: amma, to: family.you, transcript: "x", now: NOW }).user).not.toContain("earlier messages");
    expect(WORD_CARD_SCHEMA.required).toContain("earlier");
  });

  it("keeps a chosen fact only when it is whole", () => {
    expect(checkExtraction({ ...reading, earlier: [{ fact: 1, topic }] }).earlier).toEqual({ fact: 1, topic });
    expect(checkExtraction({ ...reading, earlier: [] }).earlier).toBeUndefined();
    expect(checkExtraction({ ...reading, earlier: [{ fact: 0, topic }] }).earlier).toBeUndefined();
    expect(checkExtraction({ ...reading, earlier: [{ fact: 1, topic: { ...topic, ta: "" } }] }).earlier).toBeUndefined();
    expect(checkExtraction(reading).earlier).toBeUndefined();
  });

  it("checks the remembered topic's scripts like the rest of the reading", () => {
    const wrong = { ...reading, earlier: { fact: 1, topic: { ...topic, hi: topic.kn } } };
    expect(misplacedLanguages(wrong)).toEqual(["hi"]);
    expect(misplacedLanguages({ ...reading, earlier: { fact: 1, topic } })).toEqual([]);
  });
});

describe("the card", () => {
  it("gives the remembered topic the third place and marks it", () => {
    const card = build({ ...reading, earlier: { fact: 1, topic } });
    expect(card.askAbout).toHaveLength(3);
    expect(card.askAbout.map((item) => item.from)).toEqual(["this message", "this message", "earlier call"]);
    expect(card.askAbout[2].text.en).toBe("The knee pain from two weeks ago");
  });

  it("ignores a fact number the reading was never shown", () => {
    expect(build({ ...reading, earlier: { fact: 2, topic } }).askAbout.every((item) => item.from === "this message")).toBe(true);
    expect(build({ ...reading, earlier: { fact: 1, topic } }, []).askAbout.every((item) => item.from === "this message")).toBe(true);
  });

  it("drops the remembered topic when today's topics already say it", () => {
    const same = { ...reading, ask_about: [{ ...topic }, ...reading.ask_about.slice(0, 2)] };
    const card = build({ ...same, earlier: { fact: 1, topic } });
    expect(card.askAbout.filter((item) => item.text.en === topic.en)).toHaveLength(1);
    expect(card.askAbout.every((item) => item.from === "this message")).toBe(true);
  });

  it("drops it when today's message is about the same thing", () => {
    const fine = { ...reading, translation: { ...reading.translation, en: "Nanna, my knee pain has gone completely. I am walking well now." } };
    expect(build({ ...fine, earlier: { fact: 1, topic } }).askAbout.every((item) => item.from === "this message")).toBe(true);
    expect(sameSubject("Going to the temple on Friday", "I went to the temple on Friday and had an archana done.")).toBe(true);
    // A shared day of the week is not a shared subject.
    expect(sameSubject("Going to the temple on Friday", "Call me on Friday evening.")).toBe(false);
    expect(sameSubject("Knee was hurting", "Call me on Sunday evening.")).toBe(false);
  });

  it("notes only what is in her words, and never a fact it was only shown", () => {
    const said = { ...reading, translation: { ...reading.translation, en: "Nanna, I went to the temple on Friday. Call me on Sunday evening." } };
    const card = build({ ...said, remember: ["Her knee was hurting.", "Went to the temple on Friday", "Cousin's wedding is in January"] });
    expect(card.remember).toEqual(["Went to the temple on Friday"]);
  });

  it("keeps a fact that shares even one subject word with what she said", () => {
    expect(inHerWords("Blood pressure was high", "The doctor said my BP is high and asked me to come again next week.")).toBe(true);
    expect(inHerWords("Going to the temple on Sunday", "Nanna, call me on Sunday evening at six.")).toBe(false);
  });

  it("lets a topic from today make way when it only repeats the remembered fact", () => {
    const echo = { ...reading, ask_about: [reading.ask_about[0], { ...topic, en: "The knee pain" }, reading.ask_about[1]] };
    const card = build({ ...echo, earlier: { fact: 1, topic } });
    expect(card.askAbout.map((item) => item.text.en)).toEqual(["How the week has been", "What was cooked at home", topic.en]);
  });

  it("is unchanged when nothing was remembered", () => {
    expect(build(reading).askAbout.map((item) => item.text.en)).toEqual(reading.ask_about.map((item) => item.en));
  });
});

describe("where the facts are kept", () => {
  const word = (id: string, fromId: string, at: string, remember: string[]) =>
    ({ id, fromId, toId: "karthik", arrivedAt: at, remember }) as unknown as WordRecord;

  it("reads only her own, on this line, since the day asked", async () => {
    const store = new FileStore(fs.mkdtempSync(path.join(os.tmpdir(), "maa-memory-")));
    await store.addWord("line-a", word("w-1", "amma", daysAgo(3), ["Knee was hurting"]));
    await store.addWord("line-a", word("w-2", "amma", daysAgo(40), ["Too old"]));
    await store.addWord("line-a", word("w-3", "ammamma", daysAgo(2), ["Someone else's"]));
    await store.addWord("line-b", word("w-4", "amma", daysAgo(1), ["Another family's"]));
    expect(await store.rememberedBy("line-a", "amma", new Date(daysAgo(30)))).toEqual([{ text: "Knee was hurting", at: daysAgo(3) }]);
  });

  it("asks the hosted table for her words on this line only", async () => {
    const seen: string[] = [];
    const send = (async (input: RequestInfo | URL) => {
      const url = new URL(String(input));
      seen.push(url.pathname + decodeURIComponent(url.search));
      return new Response(JSON.stringify([{ arrived_at: daysAgo(3), remember: ["Knee was hurting"] }, { arrived_at: daysAgo(5), remember: null }]));
    }) as typeof fetch;
    const store = new SupabaseStore(new Supabase({ url: "https://example.supabase.co", key: "test-key" }, send));
    expect(await store.rememberedBy("ours", "amma", new Date(daysAgo(30)))).toEqual([{ text: "Knee was hurting", at: daysAgo(3) }]);
    expect(seen[0]).toContain("/rest/v1/words?");
    expect(seen[0]).toContain("line=eq.ours");
    expect(seen[0]).toContain("from_id=eq.amma");
    expect(seen[0]).toContain("record->remember");
  });
});
