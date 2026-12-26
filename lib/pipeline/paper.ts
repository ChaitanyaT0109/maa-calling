/**
 * From the text of a paper to what she hears and what her family sees.
 *
 * Document AI has already read the page (lib/sarvam/docai.ts). Here Sarvam
 * 105B explains it in one reading, Prism weighs whether it presses her, the
 * rules in lib/rules/paper.ts decide, and Bulbul reads the result to her.
 * The record is kept as a word with a `paper` on it, so everything that
 * works for a word from home (Today, her needs, the arrival note) works
 * for a paper too.
 */
import type { Member, Paper } from "../domain/types";
import { postmarkFor } from "../domain/when";
import { UI_LANGS, isUiLang, speechInfo, type Localized, type SpeechLang, type UiLang } from "../i18n/languages";
import { PAPER_KINDS, PAPER_RULES, maskNumbers, mustAskFirst, withoutNumbers, type PaperKind } from "../rules/paper";
import { chatJson } from "../sarvam/chat";
import { isMock } from "../sarvam/config";
import { decide } from "../sarvam/decisions";
import { hasChatFixture, setChatFixture } from "../sarvam/mock";
import { readAloud } from "./readAloud";
import { moodLabel, type WordRecord } from "./wordCard";

export const PAPER_SCHEMA_NAME = "paper_card";

const perLanguage = {
  type: "object",
  properties: Object.fromEntries(UI_LANGS.map((lang) => [lang, { type: "string", minLength: 1 }])),
  required: [...UI_LANGS],
  additionalProperties: false,
} as const;

export const PAPER_SCHEMA = {
  type: "object",
  properties: {
    kind: { type: "string", enum: [...PAPER_KINDS] },
    title: perLanguage,
    summary: perLanguage,
    told: { type: "string", minLength: 1 },
    todo: { type: "array", maxItems: 1, items: perLanguage },
  },
  required: ["kind", "title", "summary", "told", "todo"],
  additionalProperties: false,
} as const;

export interface PaperReading {
  kind: PaperKind;
  title: Localized;
  summary: Localized;
  told: string;
  todo: Localized[];
}

export class UnreadablePaperError extends Error {
  constructor() {
    super("The paper could not be read.");
    this.name = "UnreadablePaperError";
  }
}

export function paperPrompt(input: { from: Member; to: Member; text: string; spoken: SpeechLang; now: Date }): { system: string; user: string } {
  const language = speechInfo(input.spoken).name;
  const system = [
    "An elderly person has photographed a paper she cannot read well: a bill, a prescription, a letter or a notice. You are given the text read from the photo. Explain it plainly. Reply with JSON only.",
    "",
    "kind: what the paper is. One of: bill, prescription, letter, notice, invitation, receipt, form, other.",
    "",
    "title: a short name for the paper, of at most six words, in English (en), Hindi (hi), Telugu (te), Tamil (ta) and Kannada (kn), each in its own script: 'Electricity bill', 'Doctor's prescription', 'Temple invitation'.",
    "",
    "summary: two short sentences for her family, in all five languages, each in its own script. Say what the paper is, who it is from if that is printed, and what it asks or tells: the amount, the date, the medicine and how often. Plain everyday words.",
    "",
    `told: the same, as two short sentences of at most thirty words in all, to be read aloud to her in ${language}, in its own script, the way a respectful younger relative would say it. Speak to her directly. Amounts and dates in words she would use.`,
    "",
    "todo: a list with at most one entry: the one thing someone should do because of this paper, as a short name of at most eight words in all five languages ('Electricity bill, Rs 840 by 5 January', 'Buy the tablets on the prescription'). An empty list if the paper asks for nothing.",
    "",
    "Rules for all of them:",
    "- Only what is on the paper. Guess nothing. If the text is too broken to tell, say so plainly in summary and told, and set kind to other.",
    "- Never write an account number, card number, service number, phone number, Aadhaar number or any other number of nine or more digits. Leave such numbers out.",
    "- Do not tell her to pay, to call a number on the paper or to share anything. Say what the paper says, not what she must do.",
    "- No medical advice beyond what the paper itself says.",
  ].join("\n");
  const user = [
    `She is ${input.from.name.en}${input.from.kin ? `, ${input.to.name.en}'s ${input.from.kin}` : ""}, in ${input.from.place.en}.`,
    `Today is ${new Intl.DateTimeFormat("en-IN", { dateStyle: "full", timeZone: "Asia/Kolkata" }).format(input.now)}.`,
    "",
    "Text read from the photo:",
    input.text.slice(0, 4000),
  ].join("\n");
  return { system, user };
}

const isFive = (value: unknown): value is Localized =>
  typeof value === "object" &&
  value !== null &&
  UI_LANGS.every((lang) => typeof (value as Record<string, unknown>)[lang] === "string" && String((value as Record<string, unknown>)[lang]).trim() !== "");

/** The model's JSON is checked like any other outside input. */
export function checkPaperReading(value: unknown): PaperReading {
  const data = value as Partial<PaperReading> | null;
  if (!data || !isFive(data.title) || !isFive(data.summary) || typeof data.told !== "string" || data.told.trim() === "") {
    throw new UnreadablePaperError();
  }
  return {
    kind: PAPER_KINDS.includes(data.kind as PaperKind) ? (data.kind as PaperKind) : "other",
    title: data.title,
    summary: data.summary,
    told: data.told.trim(),
    todo: Array.isArray(data.todo) ? data.todo.filter(isFive).slice(0, 1) : [],
  };
}

/** What she hears when a paper presses her to pay or to share a code. Written here, by rule, never by a model. */
export const ASK_FIRST: Record<UiLang, (name: string) => string> = {
  en: (name) => `This paper is asking for money or a code in a hurry. Please do not pay anyone and do not share any number. Talk to ${name} first.`,
  hi: (name) => `यह काग़ज़ जल्दी में पैसे या कोड माँग रहा है। किसी को पैसे मत दीजिए और कोई नंबर मत बताइए। पहले ${name} से बात कीजिए।`,
  te: (name) => `ఈ కాగితం తొందరపెట్టి డబ్బు గానీ కోడ్ గానీ అడుగుతోంది. ఎవరికీ డబ్బు కట్టకండి, ఏ నంబరూ చెప్పకండి. ముందు ${name}తో మాట్లాడండి.`,
  ta: (name) => `இந்தக் காகிதம் அவசரமாகப் பணம் அல்லது குறியீடு கேட்கிறது. யாருக்கும் பணம் கட்டாதீங்க, எந்த எண்ணையும் சொல்லாதீங்க. முதலில் ${name} உடன் பேசுங்கள்.`,
  kn: (name) => `ಈ ಕಾಗದ ಅವಸರದಲ್ಲಿ ಹಣ ಅಥವಾ ಕೋಡ್ ಕೇಳುತ್ತಿದೆ. ಯಾರಿಗೂ ಹಣ ಕಟ್ಟಬೇಡಿ, ಯಾವ ಸಂಖ್ಯೆಯನ್ನೂ ಹೇಳಬೇಡಿ. ಮೊದಲು ${name} ಜೊತೆ ಮಾತಾಡಿ.`,
};

const mapFive = (text: Localized, change: (value: string) => string): Localized =>
  Object.fromEntries(UI_LANGS.map((lang) => [lang, change(text[lang])])) as Localized;

const MOCK_PAPER: PaperReading = {
  kind: "bill",
  title: { en: "Electricity bill", hi: "बिजली का बिल", te: "కరెంటు బిల్లు", ta: "மின் கட்டண ரசீது", kn: "ವಿದ್ಯುತ್ ಬಿಲ್" },
  summary: {
    en: "It is the electricity bill from Coastal Power Distribution, service number 1100 2233 4471. Rs 840 is to be paid by 5 January.",
    hi: "यह कोस्टल पावर का बिजली का बिल है। 840 रुपये 5 जनवरी तक भरने हैं।",
    te: "ఇది కోస్టల్ పవర్ కరెంటు బిల్లు. 840 రూపాయలు జనవరి 5 లోపు కట్టాలి.",
    ta: "இது கோஸ்டல் பவர் மின் கட்டண ரசீது. 840 ரூபாய் ஜனவரி 5க்குள் கட்ட வேண்டும்.",
    kn: "ಇದು ಕೋಸ್ಟಲ್ ಪವರ್ ವಿದ್ಯುತ್ ಬಿಲ್. 840 ರೂಪಾಯಿ ಜನವರಿ 5ರ ಒಳಗೆ ಕಟ್ಟಬೇಕು.",
  },
  told: "ఇది కరెంటు బిల్లు అండి. 840 రూపాయలు జనవరి 5 లోపు కట్టాలి.",
  todo: [{ en: "Electricity bill, Rs 840 by 5 January", hi: "बिजली का बिल, 840 रुपये, 5 जनवरी तक", te: "కరెంటు బిల్లు, 840 రూపాయలు, జనవరి 5 లోపు", ta: "மின் கட்டணம், 840 ரூபாய், ஜனவரி 5க்குள்", kn: "ವಿದ್ಯುತ್ ಬಿಲ್, 840 ರೂಪಾಯಿ, ಜನವರಿ 5ರ ಒಳಗೆ" }],
};

/** Prism's probability that the paper presses her, or null when it cannot be asked. */
async function pressureOf(text: string, note: string): Promise<number | null> {
  try {
    const answers = await decide(
      `Text read from a paper that an elderly person received:\n"${text.slice(0, 1500)}"`,
      {
        pressure: {
          type: "noul",
          instructions:
            "Is this paper pressing the reader to pay money or to share a code, a PIN or personal details quickly, the way a scam or a threatening notice does? Answer no for an ordinary bill with an amount and a due date, a prescription, an invitation or a receipt.",
        },
      },
      note,
    );
    return answers.pressure.type === "noul" ? answers.pressure.noul : null;
  } catch (error) {
    console.error("Prism could not weigh the paper:", error);
    return null;
  }
}

/** Builds the record for one paper, with the sound of what she was told. */
export async function readPaper(input: {
  id: string;
  text: string;
  from: Member;
  to: Member;
  /** The language of her page: what she is told is spoken in it. */
  spoken: SpeechLang;
  /** The kind of image kept, for her family to open. */
  imageType: string;
  now?: Date;
}): Promise<{ record: WordRecord; voice?: Uint8Array }> {
  const now = input.now ?? new Date();
  const text = input.text.trim();
  if (text.replace(/\s/g, "").length < PAPER_RULES.minChars) throw new UnreadablePaperError();
  if (isMock() && !hasChatFixture(PAPER_SCHEMA_NAME)) setChatFixture(PAPER_SCHEMA_NAME, MOCK_PAPER);

  const prompt = paperPrompt({ from: input.from, to: input.to, text, spoken: input.spoken, now });
  const [raw, pressure] = await Promise.all([
    chatJson<unknown>({ ...prompt, schemaName: PAPER_SCHEMA_NAME, schema: PAPER_SCHEMA, maxTokens: 3000, note: `paper ${input.id}` }),
    pressureOf(text, `paper ${input.id}`),
  ]);
  const reading = checkPaperReading(raw);
  const verdict = mustAskFirst(text, pressure);

  // She is told in the language of her page. The warning is the rule's own sentence, in the nearest reading language.
  const herLang: UiLang = isUiLang(input.spoken) ? input.spoken : "en";
  const told = verdict.warn ? ASK_FIRST[herLang](input.to.name[herLang]) : withoutNumbers(reading.told);
  const paper: Paper = {
    kind: reading.kind,
    title: mapFive(reading.title, maskNumbers),
    told,
    toldLang: verdict.warn ? herLang : input.spoken,
    imageType: input.imageType,
    ...(verdict.warn ? { warn: verdict.by } : {}),
    ...(pressure !== null ? { pressure } : {}),
  };
  const summary = mapFive(reading.summary, maskNumbers);
  // A paper that presses her leaves nothing to do but talk: no errand is made of it.
  const todo = verdict.warn ? [] : reading.todo.map((item) => mapFive(item, maskNumbers));

  let voice: Uint8Array | undefined;
  try {
    voice = await readAloud(told, verdict.warn ? herLang : input.spoken, `paper ${input.id}, read to her`);
  } catch (error) {
    // The words still reach her screen and her family; only the sound is missing.
    console.error("The paper could not be read aloud:", error);
  }

  const record: WordRecord = {
    id: input.id,
    fromId: input.from.id,
    toId: input.to.id,
    arrivedAt: now.toISOString(),
    postmark: postmarkFor(input.from.place.en, now),
    durationSec: Math.max(3, Math.round(told.length / 14)),
    original: told,
    spokenLang: paper.toldLang,
    translation: summary,
    askAbout: [{ text: paper.title, from: "this message" }],
    urgency: { level: verdict.warn ? "flag_on_card" : "normal", probability: pressure ?? 0 },
    mood: moodLabel(undefined),
    heard: false,
    waveSeed: [...input.id].reduce((sum, ch) => (sum * 31 + ch.charCodeAt(0)) % 9973, 7),
    audioType: voice ? "audio/wav" : undefined,
    remember: [],
    needs: todo,
    via: "paper",
    paper,
  };
  return { record, voice };
}
