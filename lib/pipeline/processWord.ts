/**
 * A voice clip in, a call card out.
 *
 *   Saaras hears it (speech to text, in the script of the language she spoke),
 *   Sarvam 105B reads it (the message in five languages, what to ask, when to call),
 *   Sarvam Prism weighs it (urgent or not, mood),
 *   and the rules decide what goes on the card.
 *
 * Every reading is checked to be in its own script. If one is not, the model
 * is asked once more, and anything still wrong is rewritten by Mayura from
 * the English reading.
 *
 * The reading and the weighing run side by side, so the card is ready about
 * as fast as the slower of the two.
 */
import { audioExtension, baseType } from "../audio/kind";
import type { Member } from "../domain/types";
import {
  heardLang,
  sarvamCode,
  speechCode,
  speechLangFor,
  type SpeechLang,
} from "../i18n/languages";
import { chatJson } from "../sarvam/chat";
import type { OfferedFact } from "../rules/memory";
import { isMock } from "../sarvam/config";
import { decide } from "../sarvam/decisions";
import { BudgetError } from "../sarvam/ledger";
import { hasChatFixture, setChatFixture } from "../sarvam/mock";
import { transcribe, STT_REST_MAX_SECONDS } from "../sarvam/stt";
import { translate } from "../sarvam/translate";
import {
  ExtractionError,
  MOOD_LEVELS,
  WORD_CARD_SCHEMA,
  WORD_CARD_SCHEMA_NAME,
  buildWordRecord,
  checkExtraction,
  misplacedLanguages,
  repairReading,
  wordCardPrompt,
  type WordCardExtraction,
  type WordRecord,
} from "./wordCard";

export class NothingHeardError extends Error {
  constructor() {
    super("The clip had no speech in it.");
    this.name = "NothingHeardError";
  }
}

/** Sortable by time, and not guessable from outside. */
export function newWordId(fromId: string, now: Date): string {
  return `w-${fromId}-${now.getTime().toString(36)}-${crypto.randomUUID().slice(0, 6)}`;
}

/** What mock mode returns for the reading, so the whole path runs for free. */
export const MOCK_READING = {
  translation: {
    en: "Nanna, call me on Sunday evening.",
    hi: "बेटा, रविवार शाम को फ़ोन करना।",
    te: "నాన్నా, ఆదివారం సాయంత్రం ఫోన్ చెయ్యి.",
    ta: "கண்ணா, ஞாயிற்றுக்கிழமை மாலை ஃபோன் பண்ணு.",
    kn: "ಕಂದಾ, ಭಾನುವಾರ ಸಂಜೆ ಫೋನ್ ಮಾಡು.",
  },
  ask_about: [
    { en: "How the week has been", hi: "हफ़्ता कैसा रहा", te: "ఈ వారం ఎలా గడిచింది", ta: "இந்த வாரம் எப்படி இருந்தது", kn: "ಈ ವಾರ ಹೇಗಿತ್ತು" },
    { en: "What was cooked at home", hi: "घर पर क्या बना", te: "ఇంట్లో ఏం వండారు", ta: "வீட்டில் என்ன சமையல்", kn: "ಮನೆಯಲ್ಲಿ ಏನು ಅಡುಗೆ" },
    { en: "News from the neighbours", hi: "पड़ोस की ख़बर", te: "పక్కింటి వాళ్ల కబుర్లు", ta: "பக்கத்து வீட்டுச் செய்தி", kn: "ಪಕ್ಕದ ಮನೆಯ ಸುದ್ದಿ" },
  ],
  call_time: { mentioned: false, day_offset: 0, hour: 0, minute: 0 },
  remember: [],
  needs: [],
  // Mock runs always choose the first earlier fact. The rules drop it when none was offered.
  earlier: [
    {
      fact: 1,
      topic: {
      en: "The knee pain from two weeks ago",
      hi: "दो हफ़्ते पहले का घुटने का दर्द",
      te: "రెండు వారాల క్రితం మోకాలి నొప్పి",
      ta: "இரண்டு வாரங்களுக்கு முன் இருந்த முழங்கால் வலி",
        kn: "ಎರಡು ವಾರಗಳ ಹಿಂದಿನ ಮೊಣಕಾಲು ನೋವು",
      },
    },
  ],
};

type Reading = { ok: true; extraction: WordCardExtraction } | { ok: false; why: string };

/** One reading by Sarvam 105B, checked. Running out of budget is not a bad reading. */
/** What a reply was made of, without what it said: its fields, and how long each was. */
export function shapeOf(value: unknown, depth = 0): string {
  if (typeof value === "string") return `text(${value.length})`;
  if (value === null || typeof value !== "object") return typeof value;
  if (Array.isArray(value)) return `[${value.slice(0, 5).map((item) => shapeOf(item, depth + 1)).join(", ")}]`;
  if (depth > 2) return "{...}";
  return `{${Object.entries(value)
    .map(([key, inner]) => `${key}: ${shapeOf(inner, depth + 1)}`)
    .join(", ")}}`;
}

async function readOnce(prompt: { system: string; user: string }, note: string, reader?: "backup"): Promise<Reading> {
  let reading: unknown;
  try {
    reading = await chatJson<unknown>({
      ...prompt,
      schemaName: WORD_CARD_SCHEMA_NAME,
      schema: WORD_CARD_SCHEMA,
      maxTokens: 4000,
      note,
      reader,
    });
    return { ok: true, extraction: checkExtraction(reading) };
  } catch (error) {
    if (error instanceof BudgetError) throw error;
    // Keep the shape of what came back, which is how prompts get fixed, and
    // none of its words: a reading is her message, and logs are not for that.
    if (reading !== undefined) {
      console.error(`Unreadable reading (${note}):`, shapeOf(reading));
    }
    return { ok: false, why: error instanceof Error ? error.message : "The message could not be read." };
  }
}

export async function processWord(input: {
  audio: Uint8Array;
  mime: string;
  /** Length of the clip, measured where it was recorded. */
  seconds: number;
  from: Member;
  to: Member;
  /**
   * The language she is speaking. Left out, it is her usual one. "detect"
   * lets Saaras work it out from her voice, which is what the English page
   * does, so that nobody has to choose a language before speaking.
   */
  spoken?: SpeechLang | "detect";
  now?: Date;
  /** Facts from her earlier messages, already picked by lib/rules/memory.ts. */
  earlier?: OfferedFact[];
}): Promise<WordRecord> {
  const now = input.now ?? new Date();
  const asked = input.spoken ?? speechLangFor(input.from.lang);
  const started = Date.now();
  const id = newWordId(input.from.id, now);
  const seconds = Math.min(Math.ceil(input.seconds), STT_REST_MAX_SECONDS);

  const heard = await transcribe({
    file: new File([new Uint8Array(input.audio)], `${id}.${audioExtension(input.mime)}`, {
      type: baseType(input.mime),
    }),
    seconds,
    language: asked === "detect" ? undefined : speechCode(asked),
    // Her words go on the card in her own script, so English words she uses
    // are written the way she would write them ("ఫోన్", not "phone").
    mode: "transcribe",
    keyterms: [input.to.name.en, input.from.place.en],
    note: `word ${id}`,
  });
  const transcript = heard.transcript.trim();
  if (transcript === "") throw new NothingHeardError();
  const spoken: SpeechLang = asked === "detect" ? heardLang(heard.language) : asked;
  return readSaid({
    id,
    transcript,
    spoken,
    from: input.from,
    to: input.to,
    now,
    earlier: input.earlier,
    durationSec: input.seconds,
    audioType: baseType(input.mime),
    started,
  });
}

/**
 * From her words, already written down, to the card. A word left on the dial
 * comes here from Saaras. A talk with the operator comes here from the talk
 * itself, with the operator's lines beside it as context.
 */
export async function readSaid(input: {
  id?: string;
  transcript: string;
  spoken: SpeechLang;
  from: Member;
  to: Member;
  now?: Date;
  earlier?: OfferedFact[];
  durationSec: number;
  audioType?: string;
  /** When the work on this word began, for the timings. */
  started?: number;
  /** Both sides of a talk with the operator, when the words came from one. */
  talk?: { role: "you" | "operator"; text: string }[];
}): Promise<WordRecord> {
  const now = input.now ?? new Date();
  const started = input.started ?? Date.now();
  const id = input.id ?? newWordId(input.from.id, now);
  const transcript = input.transcript.trim();
  if (transcript === "") throw new NothingHeardError();
  const spoken = input.spoken;
  const hearMs = Date.now() - started;

  if (isMock() && !hasChatFixture(WORD_CARD_SCHEMA_NAME)) {
    setChatFixture(WORD_CARD_SCHEMA_NAME, MOCK_READING);
  }

  const prompt = wordCardPrompt({
    from: input.from,
    to: input.to,
    transcript,
    now,
    spoken,
    earlier: input.earlier,
    talk: input.talk,
  });
  const readStarted = Date.now();
  const [firstReading, weighed] = await Promise.all([
    readOnce(prompt, `word ${id}`),
    decide(
      transcript,
      {
        urgent: {
          type: "noul",
          instructions:
            "Does this message from an elderly parent or grandparent need the family to act right now, such as a health problem, a fall, an accident, or clear distress?",
        },
        mood: {
          type: "score",
          instructions: "How does the speaker seem to be feeling?",
          criteria: MOOD_LEVELS,
        },
      },
      `word ${id}`,
    ),
  ]);
  const readMs = Date.now() - readStarted;

  // She has already spoken. A model's bad answer is not a reason to lose her
  // message. An unusable reading goes to a second reader, an open-weight model
  // on Token Factory, which does not share the first one's bad moment or its
  // outage. Only if that fails too is Sarvam 105B asked once more.
  let extraction: WordCardExtraction;
  let readBy: "backup" | undefined;
  if (firstReading.ok) {
    extraction = firstReading.extraction;
  } else {
    console.warn(`Reading for ${id} could not be used (${firstReading.why}). Asking the backup reader.`);
    const second = await readOnce(prompt, `word ${id} backup`, "backup");
    if (second.ok) {
      extraction = second.extraction;
      readBy = "backup";
    } else {
      console.warn(`The backup reading for ${id} could not be used either (${second.why}). Asking again.`);
      const third = await readOnce(prompt, `word ${id} again`);
      if (!third.ok) throw new ExtractionError(third.why);
      extraction = third.extraction;
    }
  }

  // A reading in the wrong script is worse than none: a Hindi reader would be
  // shown Kannada. Ask once more, then repair what is left.
  let wrong = misplacedLanguages(extraction);
  if (wrong.length > 0 && !isMock()) {
    console.warn(`Reading for ${id} had the wrong script in: ${wrong.join(", ")}. Asking again.`);
    try {
      const again = checkExtraction(
        await chatJson<unknown>({
          system: prompt.system,
          user: `${prompt.user}\n\nA first answer put the wrong language in these places: ${wrong.join(", ")}. Write each language in its own script.`,
          schemaName: WORD_CARD_SCHEMA_NAME,
          schema: WORD_CARD_SCHEMA,
          maxTokens: 4000,
          note: `word ${id} again`,
        }),
      );
      if (misplacedLanguages(again).length < wrong.length) extraction = again;
    } catch {
      // The first reading stands, and goes on to be repaired.
    }
    wrong = misplacedLanguages(extraction);
  }
  if (wrong.length > 0) {
    if (wrong.includes("en")) {
      throw new ExtractionError("The reading had no usable English to work from.");
    }
    extraction = await repairReading(extraction, wrong, (english, to) =>
      translate({
        text: english,
        from: "en-IN",
        to: sarvamCode(to),
        mode: "classic-colloquial",
        note: `word ${id} repair`,
      }),
    );
    if (misplacedLanguages(extraction).length > 0) {
      throw new ExtractionError("The reading could not be put into every reading language.");
    }
  }

  const record = buildWordRecord({
    id,
    from: input.from,
    to: input.to,
    transcript,
    durationSec: input.durationSec,
    extraction,
    urgentProbability: weighed.urgent.type === "noul" ? weighed.urgent.noul : undefined,
    moodScore: weighed.mood.type === "score" ? weighed.mood.score : undefined,
    now,
    spoken,
    audioType: input.audioType,
    earlier: input.earlier,
    via: input.talk ? "operator" : undefined,
  });
  record.timings = { hearMs, readMs, totalMs: Date.now() - started };
  if (readBy) record.readBy = readBy;
  return record;
}
