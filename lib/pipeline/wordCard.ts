/**
 * From a transcript to a call card.
 *
 * Three things happen to what an elder said:
 *   1. Sarvam 105B reads it and returns structure: the message in each
 *      reading language, three things to ask about, and any call time.
 *   2. Sarvam Prism gives probabilities: is this urgent, how does she sound.
 *   3. The rules in lib/rules decide: is that call time acceptable, and does
 *      the urgency cross a threshold.
 *
 * This file holds the parts with no network in them: the schema, the prompt,
 * and the step that assembles the card. processWord.ts makes the calls.
 */
import { comingDays, postmarkFor } from "../domain/when";
import type { Member, Word } from "../domain/types";
import {
  UI_LANGS,
  isUiLang,
  speechInfo,
  speechLangFor,
  type Localized,
  type SpeechLang,
  type UiLang,
} from "../i18n/languages";
import { decideCallTime } from "../rules/callTime";
import { decideUrgency } from "../rules/urgency";

/** A card as it is kept: the wording of "when" is worked out at read time. */
export interface WordRecord extends Omit<Word, "received"> {
  /** ISO time the word arrived. */
  arrivedAt: string;
  /** MIME type of the stored voice clip, when there is one. */
  audioType?: string;
  /** Facts worth remembering for later cards, in English. */
  remember: string[];
  /** How long each step took, for the README's measured results. */
  timings?: { hearMs: number; readMs: number; totalMs: number };
  /** Things she said she needs, as the reading named them. They are kept as their own records. */
  needs?: Localized[];
}

export interface WordCardExtraction {
  translation: Localized;
  ask_about: Localized[];
  call_time: { mentioned: boolean; day_offset: number; hour: number; minute: number };
  remember: string[];
  /** Things she said she needs. A reading made before this was asked for has none. */
  needs: Localized[];
}

export const WORD_CARD_SCHEMA_NAME = "word_card";

const perLanguage = {
  type: "object",
  properties: Object.fromEntries(UI_LANGS.map((lang) => [lang, { type: "string" }])),
  required: [...UI_LANGS],
  additionalProperties: false,
} as const;

export const WORD_CARD_SCHEMA = {
  type: "object",
  properties: {
    translation: perLanguage,
    ask_about: { type: "array", items: perLanguage, minItems: 3, maxItems: 3 },
    call_time: {
      type: "object",
      properties: {
        mentioned: { type: "boolean" },
        day_offset: { type: "integer" },
        hour: { type: "integer" },
        minute: { type: "integer" },
      },
      required: ["mentioned", "day_offset", "hour", "minute"],
      additionalProperties: false,
    },
    remember: { type: "array", items: { type: "string" }, maxItems: 3 },
    needs: { type: "array", items: perLanguage, maxItems: 3 },
  },
  required: ["translation", "ask_about", "call_time", "remember", "needs"],
  additionalProperties: false,
} as const;

export function wordCardPrompt(input: {
  from: Member;
  to: Member;
  transcript: string;
  now: Date;
  /** The language the message was spoken in. Left out, it is the speaker's usual one. */
  spoken?: SpeechLang;
}): { system: string; user: string } {
  const spoken = speechInfo(input.spoken ?? speechLangFor(input.from.lang)).name;
  const days = comingDays(input.now)
    .map((day) => `${day.offset} = ${day.label}${day.offset === 0 ? " (today)" : ""}`)
    .join("\n");

  const system = [
    "You help a family read a short voice message that an elder left for a younger family member.",
    "You are given who spoke, who it is for, the language spoken, and the speech-to-text transcript in that language. It may be any Indian language. English words may appear in Latin letters. Reply with JSON only.",
    "",
    "translation: the whole message in English (en), Hindi (hi), Telugu (te), Tamil (ta) and Kannada (kn), each in its own script.",
    "- Write it as the speaker would say it herself or himself: first person, warm, everyday speech, never formal.",
    "- The speaker is talking to the listener. A word of address at the start is the speaker calling the listener. It is never the speaker's own name, and the speaker's name must not appear unless it was said.",
    "- Elders often call a child by a pet name that literally means something else: Telugu 'nanna', 'kanna', 'bangaram', 'ra', 'talli'; Hindi 'beta', 'babu'; Tamil 'kanna', 'pa'; Kannada 'kanda', 'putta'; Malayalam 'mone', 'mole', 'kutta'; Marathi 'bala', 'raja'; Bengali 'baba', 'shona', 'khoka'; Gujarati 'beta', 'dikra'; Punjabi 'puttar'; Odia 'dhana', 'baba'. Never translate these as 'father', 'dad' or 'mother'.",
    "- In English, write the pet name the speaker actually used, spelled out in Latin letters: if the transcript says 'నాన్నా', write 'Nanna,'; if it says 'മോനേ', write 'Mone,'. Do not swap it for a different pet name. In Hindi, Telugu, Tamil and Kannada, when that is not the language spoken, use the pet name a parent would naturally use in that language (Hindi 'बेटा', Telugu 'కన్నా', Tamil 'கண்ணா', Kannada 'ಕಂದಾ').",
    "- In English the pet name is spelled by its sound and nothing else: 'બેટા' is 'Beta,', 'ਪੁੱਤਰ' is 'Puttar,', 'বাবা' is 'Baba,'. Never put 'son', 'dear', 'child' or 'bhai' in its place.",
    "- Write times the way people say them: '6 in the evening' or '6 PM'. Never the 24-hour clock in the message itself.",
    "- An elder speaks to a child informally. Keep that register throughout each language (in Hindi the 'तुम' forms, never 'आप'; in Kannada 'ನೀನು' forms).",
    "- Every one of the five languages must be filled in, each in its own script, with no Latin letters except for English words the speaker used. hi is written in Devanagari, te in Telugu script, ta in Tamil script, kn in Kannada script. Never copy one language's text into another language's place, even when the message was spoken in one of them.",
    "- A request stays a direct request in every language, in the plain form a parent uses with a child: Telugu 'ఫోన్ చెయ్యి', 'చెప్పు'; Hindi 'फ़ोन करना', 'बताना'; Tamil 'போன் பண்ணு', 'சொல்லு'; Kannada 'ಫೋನ್ ಮಾಡು', 'ಹೇಳು'. Never turn it into a noun such as 'calling' or 'telling'.",
    "- A request such as 'phone me' or 'call once' is addressed to the listener. Keep it as a request to the listener.",
    "- Keep names of people, places, festivals and food as they are. Add nothing that was not said.",
    "",
    "ask_about: exactly three short topics the listener could ask about when they call back. Each is a noun phrase of at most nine words, in all five languages, written without he or she (for example 'The exams, and how they went').",
    "- Take them from what was said. Do not use the call itself as a topic, and do not use where people live unless the speaker mentioned it.",
    "- If the message gives fewer than three, fill the rest with simple, safe questions about the speaker's own days: how the week has been, health, what was cooked at home. Never invent a visit, an event or a plan.",
    "",
    "call_time: when the speaker says when to call.",
    "- mentioned is true only if a day or a time of day is named.",
    "- day_offset is the number of days from today, using the list of days below.",
    "- hour and minute use the 24-hour clock. If only a part of the day is named, use 9:00 for morning, 14:00 for afternoon, 18:00 for evening and 20:00 for night.",
    "- If nothing is mentioned, set mentioned to false and the three numbers to 0.",
    "",
    "remember: up to three short facts in English worth remembering for later calls (plans, health, events). An empty list if there are none.",
    "",
    "needs: things the speaker says she or he has run out of, wants brought or bought, or wants done: groceries, a medicine, a bill to pay, something to repair. At most three.",
    "- Each is a short name for the thing, of at most six words, in all five languages, each in its own script: 'Rice', 'Eye drops', 'The electricity bill'.",
    "- Name each thing once, as the thing itself and not as an instruction: 'Eye drops', never also 'Bring the eye drops'.",
    "- Only what was actually said. A wish to be called or visited is not a need. If nothing of the kind was said, an empty list.",
  ].join("\n");

  const user = [
    `Speaker: ${input.from.name.en}${input.from.kin ? `, the listener's ${input.from.kin}` : ""}, in ${input.from.place.en}.`,
    `Language spoken: ${spoken}.`,
    `Listener: ${input.to.name.en}, in ${input.to.place.en}.`,
    "",
    "Days, counted in India time:",
    days,
    "",
    "Transcript:",
    input.transcript,
  ].join("\n");

  return { system, user };
}

/** Prism scores mood from 0 (very low) to 4 (very good). */
export const MOOD_LEVELS = ["very low", "low", "neutral", "good", "very good"];

const MOOD_LABELS: Localized[] = [
  { en: "Very low", hi: "बहुत उदासी", te: "చాలా దిగులుగా", ta: "மிகவும் சோர்வாக", kn: "ತುಂಬಾ ಬೇಸರದಿಂದ" },
  { en: "A little low", hi: "थोड़ी उदासी", te: "కాస్త దిగులుగా", ta: "கொஞ்சம் சோர்வாக", kn: "ಸ್ವಲ್ಪ ಬೇಸರದಿಂದ" },
  { en: "Calm", hi: "शांत मन", te: "నిదానంగా", ta: "அமைதியாக", kn: "ಶಾಂತವಾಗಿ" },
  { en: "Warm", hi: "अपनापन", te: "ఆప్యాయంగా", ta: "பாசமாக", kn: "ಪ್ರೀತಿಯಿಂದ" },
  { en: "Happy", hi: "ख़ुशी", te: "సంతోషంగా", ta: "மகிழ்ச்சியாக", kn: "ಸಂತೋಷದಿಂದ" },
];

export function moodLabel(score: number | undefined): Localized {
  const index = score === undefined || Number.isNaN(score) ? 2 : Math.round(score);
  return MOOD_LABELS[Math.min(Math.max(index, 0), MOOD_LABELS.length - 1)];
}

function capitalise(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function isLocalized(value: unknown): value is Localized {
  return (
    typeof value === "object" &&
    value !== null &&
    UI_LANGS.every((lang) => {
      const text = (value as Record<string, unknown>)[lang];
      return typeof text === "string" && text.trim() !== "";
    })
  );
}

/** The Unicode block each reading language is written in. English is checked the other way round. */
const SCRIPT_BLOCK: Record<Exclude<UiLang, "en">, [number, number]> = {
  hi: [0x0900, 0x097f],
  te: [0x0c00, 0x0c7f],
  ta: [0x0b80, 0x0bff],
  kn: [0x0c80, 0x0cff],
};

/** How much of a text's Indian-script lettering falls in one block, 0 to 1. */
function shareInBlock(text: string, [low, high]: [number, number]): { share: number; letters: number } {
  let indic = 0;
  let own = 0;
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0;
    // The danda is shared by every Indian script, so it says nothing.
    if (code < 0x0900 || code > 0x0d7f || code === 0x0964 || code === 0x0965) continue;
    indic += 1;
    if (code >= low && code <= high) own += 1;
  }
  return { share: indic === 0 ? 0 : own / indic, letters: indic };
}

/** True when a piece of text is written in the script its language uses. */
export function inOwnScript(text: string, lang: UiLang): boolean {
  if (lang === "en") {
    const latin = [...text].filter((ch) => /[a-z]/i.test(ch)).length;
    const { letters } = shareInBlock(text, [0, 0]);
    return latin > 0 && letters <= latin / 4;
  }
  const { share, letters } = shareInBlock(text, SCRIPT_BLOCK[lang]);
  return letters > 0 && share >= 0.8;
}

/**
 * The reading languages whose text is in the wrong script somewhere in a
 * reading. A model sometimes copies one language into another's place, most
 * often the language that was spoken. That must never reach a card.
 */
export function misplacedLanguages(extraction: WordCardExtraction): UiLang[] {
  const texts = [extraction.translation, ...extraction.ask_about];
  return UI_LANGS.filter((lang) => texts.some((text) => !inOwnScript(text[lang], lang)));
}

/**
 * Rewrites the misplaced languages from the English reading, with whatever
 * translator is handed in. The English reading is the one a model gets right
 * most reliably, so it is the safe thing to work from.
 */
export async function repairReading(
  extraction: WordCardExtraction,
  wrong: UiLang[],
  translate: (english: string, to: UiLang) => Promise<string>,
): Promise<WordCardExtraction> {
  const fix = async (text: Localized): Promise<Localized> => {
    const fixed = { ...text };
    for (const lang of wrong) {
      if (lang !== "en" && !inOwnScript(text[lang], lang)) {
        fixed[lang] = await translate(text.en, lang);
      }
    }
    return fixed;
  };
  return {
    ...extraction,
    translation: await fix(extraction.translation),
    ask_about: await Promise.all(extraction.ask_about.map(fix)),
  };
}

export class ExtractionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ExtractionError";
  }
}

/** The model's JSON is checked like any other outside input. */
export function checkExtraction(value: unknown): WordCardExtraction {
  const data = value as Partial<WordCardExtraction> | null;
  if (!data || !isLocalized(data.translation)) {
    throw new ExtractionError("The reading did not include the message in all five languages.");
  }
  if (!Array.isArray(data.ask_about) || data.ask_about.length < 1 || !data.ask_about.every(isLocalized)) {
    throw new ExtractionError("The reading did not include things to ask about.");
  }
  const time = data.call_time;
  const numbers = time ? [time.day_offset, time.hour, time.minute] : [];
  if (!time || typeof time.mentioned !== "boolean" || !numbers.every(Number.isFinite)) {
    throw new ExtractionError("The reading did not include a call time field.");
  }
  return {
    translation: data.translation,
    ask_about: data.ask_about.slice(0, 3),
    call_time: time,
    remember: Array.isArray(data.remember)
      ? data.remember.filter((fact): fact is string => typeof fact === "string").slice(0, 3)
      : [],
    // A need that is not in all five languages is dropped, never guessed at.
    needs: Array.isArray(data.needs) ? data.needs.filter(isLocalized).slice(0, 3) : [],
  };
}

/**
 * Assemble the card. The model supplied wording; everything that is a
 * decision (is this time allowed, is this urgent) is made here by the rules.
 */
export function buildWordRecord(input: {
  id: string;
  from: Member;
  to: Member;
  transcript: string;
  durationSec: number;
  extraction: WordCardExtraction;
  urgentProbability?: number;
  moodScore?: number;
  now: Date;
  audioType?: string;
  /** The language the message was spoken in. Left out, it is the speaker's usual one. */
  spoken?: SpeechLang;
}): WordRecord {
  const spoken = input.spoken ?? speechLangFor(input.from.lang);
  // Her own words are never replaced by a model's rewrite of them. When she
  // spoke one of the reading languages, that reading is simply what she said.
  const translation: Localized = isUiLang(spoken)
    ? { ...input.extraction.translation, [spoken]: input.transcript }
    : { ...input.extraction.translation };

  let bestTime: Localized | undefined;
  let bestTimeAt: string | undefined;
  const proposed = input.extraction.call_time;
  if (proposed.mentioned) {
    const decision = decideCallTime(
      { dayOffset: proposed.day_offset, hour: proposed.hour, minute: proposed.minute },
      input.now,
    );
    if (decision.ok) {
      bestTimeAt = decision.at.toISOString();
      bestTime = {
        en: capitalise(decision.readback["en-IN"]),
        hi: decision.readback["hi-IN"],
        te: decision.readback["te-IN"],
        ta: decision.readback["ta-IN"],
        kn: decision.readback["kn-IN"],
      };
    }
  }

  // The emergency words are listed in a few languages only. The English
  // reading is checked beside her own words, so the rule holds in all of them.
  const urgency = decideUrgency({
    text: `${input.transcript}\n${input.extraction.translation.en}`,
    urgentProbability: input.urgentProbability,
  });

  // A stable number from the id, so the same clip always draws the same wave.
  const waveSeed = [...input.id].reduce((sum, ch) => (sum * 31 + ch.charCodeAt(0)) % 9973, 7);

  return {
    id: input.id,
    fromId: input.from.id,
    toId: input.to.id,
    arrivedAt: input.now.toISOString(),
    postmark: postmarkFor(input.from.place.en, input.now),
    durationSec: Math.max(1, Math.round(input.durationSec)),
    original: input.transcript,
    spokenLang: spoken,
    translation,
    askAbout: input.extraction.ask_about.map((text) => ({ text, from: "this message" as const })),
    bestTime,
    bestTimeAt,
    urgency: { level: urgency.level, probability: urgency.probability ?? 0 },
    mood: moodLabel(input.moodScore),
    heard: false,
    waveSeed,
    audioType: input.audioType,
    remember: input.extraction.remember,
    needs: input.extraction.needs,
  };
}
