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
import { agoLabel, inHerWords, sameSubject, type OfferedFact } from "../rules/memory";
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
  /** One of her earlier facts, worded as a topic, when the reading chose one. `fact` counts from 1. */
  earlier?: { fact: number; topic: Localized };
}

export const WORD_CARD_SCHEMA_NAME = "word_card";

const perLanguage = {
  type: "object",
  // Never empty: a reading with a blank language is refused and asked for again.
  properties: Object.fromEntries(UI_LANGS.map((lang) => [lang, { type: "string", minLength: 1 }])),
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
    earlier: {
      type: "array",
      maxItems: 1,
      items: {
        type: "object",
        properties: { fact: { type: "integer" }, topic: perLanguage },
        required: ["fact", "topic"],
        additionalProperties: false,
      },
    },
  },
  required: ["translation", "ask_about", "call_time", "remember", "needs", "earlier"],
  additionalProperties: false,
} as const;

export function wordCardPrompt(input: {
  from: Member;
  to: Member;
  transcript: string;
  now: Date;
  /** The language the message was spoken in. Left out, it is the speaker's usual one. */
  spoken?: SpeechLang;
  /** Facts noted from the speaker's earlier messages, as lib/rules/memory.ts picked them. */
  earlier?: OfferedFact[];
  /** Both sides of a talk with the operator, in order, when the words came from one. `transcript` is then her side alone. */
  talk?: { role: "you" | "operator"; text: string }[];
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
    "ask_about: exactly three short topics the listener could ask about when they call back. Each is a noun phrase of at most nine words, in all five languages, written without he or she (for example 'The week, and how it has been').",
    "- Take them from what was said. Do not use the call itself as a topic, and do not use where people live unless the speaker mentioned it.",
    "- If the message gives fewer than three, fill the rest with simple, safe questions about the speaker's own days: how the week has been, health, what was cooked at home. Never invent a visit, an event or a plan.",
    "",
    "call_time: when the speaker says when to call.",
    "- mentioned is true only if a day or a time of day is named.",
    "- day_offset is the number of days from today, using the list of days below.",
    "- hour and minute use the 24-hour clock. If only a part of the day is named, use 9:00 for morning, 14:00 for afternoon, 18:00 for evening and 20:00 for night.",
    "- If nothing is mentioned, set mentioned to false and the three numbers to 0.",
    "",
    "remember: up to three short facts in English about the speaker's own life that would be worth asking about in a later call: the speaker's health, plans, or something coming up. An empty list if there are none.",
    "- Write each as one short plain sentence with no name in it, using the speaker's own nouns.",
    "- Not the wish to be called, not things to be bought or done (those go in needs), and not facts about the listener.",
    "- Only from this transcript. Never copy a fact from the list of earlier facts.",
    "",
    "needs: things the speaker says she or he has run out of, wants brought or bought, or wants done: groceries, a medicine, a bill to pay, something to repair. At most three.",
    "- Each is a short name for the thing, of at most six words, in all five languages, each in its own script: 'Rice', 'Eye drops', 'The electricity bill'.",
    "- Name each thing once, as the thing itself and not as an instruction: 'Eye drops', never also 'Bring the eye drops'.",
    "- Only what was actually said. A wish to be called or visited is not a need. If nothing of the kind was said, an empty list.",
    "",
    "earlier: a list with at most one entry, about the numbered facts from the speaker's earlier messages when any are listed below the transcript. An empty list if no facts are listed or none fits.",
    "- If one of them is still worth asking about when the listener calls (health, a plan, something that was coming up), give one entry: fact is its number, and topic is a short topic about it in all five languages, each in its own script, written like ask_about and saying roughly when it was: 'The knee pain from two weeks ago'.",
    "- A fact is not eligible if this transcript mentions the same subject at all (the fact is about a knee and the transcript mentions the knee): the transcript is newer than the fact. Then choose another fact, or none.",
    "- Choose the one a caring child would most want to ask about. The topics in ask_about come from this transcript only, never from the earlier facts.",
    "- translation, ask_about and everything else are filled in exactly as they would be with no earlier facts.",
  ].join("\n");

  const user = [
    `Speaker: ${input.from.name.en}${input.from.kin ? `, the listener's ${input.from.kin}` : ""}, in ${input.from.place.en}.`,
    `Language spoken: ${spoken}.`,
    `Listener: ${input.to.name.en}, in ${input.to.place.en}.`,
    "",
    "Days, counted in India time:",
    days,
    "",
    ...(input.talk && input.talk.length > 0
      ? [
          "The speaker said this in a short phone talk with the family's telephone operator, who asked who the message is for and when to call. The whole talk, in order:",
          ...input.talk.slice(0, 40).map((line) => `${line.role === "you" ? "Speaker" : "Operator"}: ${line.text.slice(0, 300)}`),
          "",
          "Write translation as the one message the speaker wants passed on to the listener, in the speaker's own voice, put together from the Speaker lines: what she wants told, what she wants asked, and when to call. Bare answers such as yes or thank you are not part of the message. The Operator lines only help you follow the talk.",
          "",
          "Transcript (the Speaker lines alone):",
          input.transcript,
        ]
      : ["Transcript:", input.transcript]),
    ...(input.earlier && input.earlier.length > 0
      ? [
          "",
          "Facts noted from this speaker's earlier messages (not from this one):",
          ...input.earlier.map((fact, index) => `${index + 1}. (${agoLabel(fact.daysAgo)}) ${fact.text}`),
        ]
      : []),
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
  const texts = [extraction.translation, ...extraction.ask_about, ...(extraction.earlier ? [extraction.earlier.topic] : [])];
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
    ...(extraction.earlier ? { earlier: { ...extraction.earlier, topic: await fix(extraction.earlier.topic) } } : {}),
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
  // The reading gives a list of at most one; a reading made before memory has none.
  const listed = (value as { earlier?: unknown }).earlier;
  const earlier = (Array.isArray(listed) ? listed[0] : undefined) as { fact?: unknown; topic?: unknown } | undefined;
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
    // A remembered topic is kept only when it is whole: chosen, numbered, and worded in all five languages.
    ...(earlier && typeof earlier.fact === "number" && Number.isInteger(earlier.fact) && earlier.fact >= 1 && isLocalized(earlier.topic)
      ? { earlier: { fact: earlier.fact, topic: earlier.topic } }
      : {}),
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
  /** The earlier facts the reading was shown, in the order it was shown them. */
  earlier?: OfferedFact[];
  /** Set when the words came from a talk with the operator, not from the dial. */
  via?: "operator";
}): WordRecord {
  const spoken = input.spoken ?? speechLangFor(input.from.lang);
  // Her own words are never replaced by a model's rewrite of them. When she
  // spoke one of the reading languages, that reading is simply what she said.
  // A talk with the operator is the exception: her side of it is many short
  // lines ("yes, that is right", "no, nothing else"), so the reading in her
  // language is the one message she wants passed on. Her lines stay whole in
  // `original`, and the card shows both.
  const translation: Localized =
    isUiLang(spoken) && input.via !== "operator"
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

  // A remembered topic counts only if it names a fact the reading was really
  // shown. It takes the third place, so two topics always come from today.
  const chosen = input.extraction.earlier;
  const fromToday = input.extraction.ask_about.map((text) => ({ text, from: "this message" as const }));
  const plain = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  // It is also dropped when today's topics already say the same thing.
  const fact = chosen ? input.earlier?.[chosen.fact - 1] : undefined;
  // And when today's message is about the same thing as the fact: her newer words win.
  const remembered =
    chosen &&
    fact &&
    !fromToday.some((item) => plain(item.text.en) === plain(chosen.topic.en)) &&
    !sameSubject(fact.text, input.extraction.translation.en)
      ? chosen.topic
      : undefined;
  // What is noted for later comes from this message only: a fact the reading was shown is never noted again.
  const shown = new Set((input.earlier ?? []).map((fact) => plain(fact.text)));
  // And it has to be in her words: a fact that shares no subject word with the English reading of what she said is not kept.
  const remember = input.extraction.remember.filter(
    (fact) => !shown.has(plain(fact)) && inHerWords(fact, input.extraction.translation.en),
  );
  // Today's topics that only repeat the remembered fact make way for it.
  const askAbout =
    remembered && fact
      ? [
          ...fromToday.filter((item) => !sameSubject(fact.text, item.text.en)).slice(0, 2),
          { text: remembered, from: "earlier call" as const },
        ]
      : fromToday;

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
    askAbout,
    bestTime,
    bestTimeAt,
    urgency: { level: urgency.level, probability: urgency.probability ?? 0 },
    mood: moodLabel(input.moodScore),
    heard: false,
    waveSeed,
    audioType: input.audioType,
    remember,
    needs: input.extraction.needs,
    ...(input.via ? { via: input.via } : {}),
  };
}
