/**
 * Languages: every language she can speak has a full screen, written in its
 * own script, and a message keeps the language it was spoken in.
 */
import { describe, expect, it } from "vitest";
import { family, memberById } from "../lib/fixtures/family";
import { getStrings } from "../lib/i18n";
import { languageOf } from "../lib/pipeline/readAloud";
import { REPLY_VOICES } from "../lib/sarvam/voices";
import { elderStrings, type ElderStrings } from "../lib/i18n/elder";
import {
  SPEECH_LANGS,
  UI_LANGS,
  heardLang,
  isSpeechLang,
  scriptTag,
  speechCode,
  speechInfo,
  speechLangFor,
  type SpeechLang,
} from "../lib/i18n/languages";
import {
  buildWordRecord,
  inOwnScript,
  misplacedLanguages,
  repairReading,
  wordCardPrompt,
  type WordCardExtraction,
} from "../lib/pipeline/wordCard";

/** The Unicode block each language is written in. Hindi and Marathi share one. */
const SCRIPT: Record<Exclude<SpeechLang, "en">, [number, number]> = {
  hi: [0x0900, 0x097f],
  mr: [0x0900, 0x097f],
  bn: [0x0980, 0x09ff],
  pa: [0x0a00, 0x0a7f],
  gu: [0x0a80, 0x0aff],
  od: [0x0b00, 0x0b7f],
  ta: [0x0b80, 0x0bff],
  te: [0x0c00, 0x0c7f],
  kn: [0x0c80, 0x0cff],
  ml: [0x0d00, 0x0d7f],
};

/** Marks every Indian script shares: the danda, and the joiners that shape letters. */
const SHARED = new Set([0x0964, 0x0965, 0x200c, 0x200d]);

/** Letters from an Indian script other than the one this language is written in. */
function strays(text: string, lang: Exclude<SpeechLang, "en">): string[] {
  const [low, high] = SCRIPT[lang];
  return [...text].filter((ch) => {
    const code = ch.codePointAt(0) ?? 0;
    const indic = code >= 0x0900 && code <= 0x0d7f;
    return indic && !SHARED.has(code) && (code < low || code > high);
  });
}

function hasOwnScript(text: string, lang: Exclude<SpeechLang, "en">): boolean {
  const [low, high] = SCRIPT[lang];
  return [...text].some((ch) => {
    const code = ch.codePointAt(0) ?? 0;
    return code >= low && code <= high;
  });
}

function lines(t: ElderStrings): string[] {
  return [
    t.language, t.greeting("X"), t.press, t.pressHint, t.dialling, t.listening,
    t.listeningHint, t.hangUp, t.safety, t.sending, t.sent("X"), t.micBlocked,
    t.notHeard, t.failed, t.replyTitle, t.replyListen, t.replyHeard,
  ];
}

const amma = memberById("amma");
const NOW = new Date("2026-12-25T04:30:00Z");

describe("the languages she can speak", () => {
  it("are ten Indian languages and English, each with a Sarvam code", () => {
    expect(SPEECH_LANGS).toHaveLength(11);
    expect(SPEECH_LANGS.filter((lang) => lang !== "en")).toHaveLength(10);
    for (const lang of SPEECH_LANGS) {
      expect(speechCode(lang)).toBe(`${lang}-IN`);
      expect(speechLangFor(speechCode(lang))).toBe(lang);
      expect(speechInfo(lang).nativeName).not.toBe("");
    }
    // Every reading language is also one she can speak.
    for (const lang of UI_LANGS) expect(isSpeechLang(lang)).toBe(true);
    expect(isSpeechLang("fr")).toBe(false);
  });

  it("each have every line of her screen", () => {
    for (const lang of SPEECH_LANGS) {
      for (const line of lines(elderStrings(lang))) {
        expect(line.trim(), `${lang} has an empty line`).not.toBe("");
      }
    }
  });

  it("each keep to their own script, with no letters strayed in from another", () => {
    for (const lang of SPEECH_LANGS) {
      if (lang === "en") continue;
      for (const line of lines(elderStrings(lang))) {
        expect(strays(line, lang), `${lang}: "${line}"`).toEqual([]);
        expect(hasOwnScript(line, lang), `${lang}: "${line}" is not in its script`).toBe(true);
      }
      // Its own name in the menu is in its own script too.
      expect(strays(speechInfo(lang).nativeName, lang)).toEqual([]);
    }
  });

  it("are all named in each reading language", () => {
    for (const reader of UI_LANGS) {
      const names = getStrings(reader).languages;
      for (const lang of SPEECH_LANGS) {
        expect(names[lang].trim(), `${reader} has no name for ${lang}`).not.toBe("");
        if (reader !== "en") expect(strays(names[lang], reader)).toEqual([]);
      }
    }
  });
});

describe("a message keeps the language it was spoken in", () => {
  const reading: WordCardExtraction = {
    translation: { en: "Mone, call me on Sunday.", hi: "h", te: "model's Telugu", ta: "t", kn: "k" },
    ask_about: [{ en: "The week", hi: "h", te: "t", ta: "t", kn: "k" }],
    call_time: { mentioned: false, day_offset: 0, hour: 0, minute: 0 },
    remember: [],
    needs: [],
  };
  const build = (spoken: SpeechLang | undefined, transcript: string, extraction = reading) =>
    buildWordRecord({
      id: "w-amma-lang",
      from: amma,
      to: family.you,
      transcript,
      durationSec: 5,
      extraction,
      urgentProbability: 0.02,
      now: NOW,
      spoken,
    });

  it("is her usual language when none is given", () => {
    const record = build(undefined, "నాన్నా, ఫోన్ చెయ్యి.");
    expect(record.spokenLang).toBe("te");
    expect(record.translation.te).toBe(record.original);
  });

  it("keeps her words as the original and leaves every reading to the model", () => {
    const said = "മോനേ, ഞായറാഴ്ച വിളിക്കണം.";
    const record = build("ml", said);
    expect(record.spokenLang).toBe("ml");
    expect(record.original).toBe(said);
    // Telugu is now a reading like any other, not her words.
    expect(record.translation.te).toBe("model's Telugu");
    expect(record.translation.en).toBe("Mone, call me on Sunday.");
  });

  it("puts her words in the reading of the language she spoke", () => {
    const said = "बेटा, रविवार को फ़ोन करना।";
    const record = build("hi", said);
    expect(record.translation.hi).toBe(said);
    expect(record.translation.te).toBe("model's Telugu");
  });

  it("catches an emergency in any language through the English reading", () => {
    // No Malayalam words are on the emergency list; the English reading is.
    const record = build("ml", "എനിക്ക് നെഞ്ചുവേദന ഉണ്ട്.", {
      ...reading,
      translation: { ...reading.translation, en: "I have chest pain." },
    });
    expect(record.urgency.level).toBe("alert_now");
  });

  it("tells the model which language it is reading", () => {
    const prompt = wordCardPrompt({ from: amma, to: family.you, transcript: "x", now: NOW, spoken: "bn" });
    expect(prompt.user).toContain("Language spoken: Bengali.");
    // Bengali parents say "baba" to a son, which is also the word for father.
    expect(prompt.system).toContain("Bengali 'baba'");
    expect(wordCardPrompt({ from: amma, to: family.you, transcript: "x", now: NOW }).user).toContain(
      "Language spoken: Telugu.",
    );
  });
});

describe("a reading in the wrong script never reaches a card", () => {
  // What Sarvam 105B really returned for a Kannada message on 25 Dec 2026:
  // the Kannada text copied into the Hindi and Telugu places.
  const kannada = "ಕಂದಾ, ಭಾನುವಾರ ಸಂಜೆ 6 ಗಂಟೆಗೆ ಫೋನ್ ಮಾಡು.";
  const copied: WordCardExtraction = {
    translation: {
      en: "Kanda, call me on Sunday evening at 6 o'clock.",
      hi: kannada,
      te: kannada,
      ta: "கண்ணா, ஞாயிற்றுக்கிழமை மாலை 6 மணிக்கு போன் பண்ணு.",
      kn: kannada,
    },
    ask_about: [
      { en: "How the exam went", hi: "परीक्षा कैसी रही", te: "పరీక్ష ఎలా జరిగింది", ta: "தேர்வு எப்படி இருந்தது", kn: "ಪರೀಕ್ಷೆ ಹೇಗಾಯಿತು" },
    ],
    call_time: { mentioned: false, day_offset: 0, hour: 0, minute: 0 },
    remember: [],
    needs: [],
  };

  it("knows each reading language's script", () => {
    expect(inOwnScript("बेटा, फ़ोन करना।", "hi")).toBe(true);
    expect(inOwnScript(kannada, "hi")).toBe(false);
    expect(inOwnScript(kannada, "te")).toBe(false);
    expect(inOwnScript(kannada, "kn")).toBe(true);
    // English words she used are fine inside her own script.
    expect(inOwnScript("నాన్నా, exams అయిపోయాయా? phone చెయ్యి.", "te")).toBe(true);
    expect(inOwnScript("Kanda, call me on Sunday.", "en")).toBe(true);
    expect(inOwnScript(kannada, "en")).toBe(false);
    // A reading that is only Latin letters is not Hindi.
    expect(inOwnScript("Beta, phone karna.", "hi")).toBe(false);
  });

  it("names the languages that were put in the wrong place", () => {
    expect(misplacedLanguages(copied)).toEqual(["hi", "te"]);
    expect(
      misplacedLanguages({
        ...copied,
        translation: { ...copied.translation, hi: "कंदा, रविवार शाम 6 बजे फ़ोन करना।", te: "కన్నా, ఆదివారం సాయంత్రం 6 గంటలకు ఫోన్ చెయ్యి." },
      }),
    ).toEqual([]);
  });

  it("rewrites only what is wrong, from the English reading", async () => {
    const asked: string[] = [];
    const fixed = await repairReading(copied, ["hi", "te"], async (english, to) => {
      asked.push(`${to}: ${english}`);
      return to === "hi" ? "बेटा, रविवार शाम 6 बजे फ़ोन करना।" : "కన్నా, ఆదివారం సాయంత్రం 6 గంటలకు ఫోన్ చెయ్యి.";
    });
    expect(misplacedLanguages(fixed)).toEqual([]);
    // Tamil, Kannada and the things to ask were right, so they were left alone.
    expect(fixed.translation.ta).toBe(copied.translation.ta);
    expect(fixed.translation.kn).toBe(kannada);
    expect(fixed.ask_about).toEqual(copied.ask_about);
    expect(asked).toEqual([
      "hi: Kanda, call me on Sunday evening at 6 o'clock.",
      "te: Kanda, call me on Sunday evening at 6 o'clock.",
    ]);
  });
});

describe("the English screen does not assume a language", () => {
  it("takes the language Saaras says it heard", () => {
    expect(heardLang("te-IN")).toBe("te");
    expect(heardLang("bn-IN")).toBe("bn");
    // Saaras writes Odia two ways.
    expect(heardLang("od-IN")).toBe("od");
    expect(heardLang("or-IN")).toBe("od");
    // A language the operator does not speak, or no answer, falls back to English.
    expect(heardLang("ur-IN")).toBe("en");
    expect(heardLang(undefined)).toBe("en");
  });

  it("is the only screen with the line about speaking any language", () => {
    expect(elderStrings("en").note).toContain("any of ten Indian languages");
    for (const lang of SPEECH_LANGS) {
      if (lang !== "en") expect(elderStrings(lang).note).toBeUndefined();
    }
  });
});

describe("replies she can hear", () => {
  it("has a voice for every language she can speak, named for that language", () => {
    for (const lang of SPEECH_LANGS) {
      const voice = REPLY_VOICES[lang];
      expect(voice, `no voice for ${lang}`).toBeTruthy();
      // Bulbul names a voice name_language_style. Odia is written "or" there.
      expect(voice.split("_")[1]).toBe(lang === "od" ? "or" : lang);
    }
  });

  it("reads the language tag of a reply off its script", () => {
    expect(scriptTag("అమ్మా, పరీక్షలు బాగా జరిగాయి.")).toBe("te");
    expect(scriptTag("അമ്മേ, exam നന്നായി പോയി.")).toBe("ml");
    expect(scriptTag("মা, পরীক্ষা ভালো হয়েছে।")).toBe("bn");
    expect(scriptTag("ମା, ପରୀକ୍ଷା ଭଲ ହେଲା।")).toBe("or");
    expect(scriptTag("Amma, exams went well.")).toBe("en");
    // English words first do not hide the script that follows.
    expect(scriptTag("Exams బాగా జరిగాయి.")).toBe("te");
  });

  it("picks the voice for a reply from the script it is written in", () => {
    expect(languageOf("అమ్మా, పరీక్షలు బాగా జరిగాయి.")).toBe("te");
    expect(languageOf("ମା, ପରୀକ୍ଷା ଭଲ ହେଲା।")).toBe("od");
    expect(languageOf("অম্মা, পরীক্ষা ভালো হয়েছে।")).toBe("bn");
    expect(languageOf("Amma, exams went well.")).toBe("en");
  });
});
