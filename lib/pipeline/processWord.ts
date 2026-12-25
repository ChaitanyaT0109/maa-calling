/**
 * A voice clip in, a call card out.
 *
 *   Saaras hears it (speech to text, in her own script),
 *   Sarvam 105B reads it (the message in five languages, what to ask, when to call),
 *   Sarvam Prism weighs it (urgent or not, mood),
 *   and the rules decide what goes on the card.
 *
 * The reading and the weighing run side by side, so the card is ready about
 * as fast as the slower of the two.
 */
import { audioExtension, baseType } from "../audio/kind";
import type { Member } from "../domain/types";
import { chatJson } from "../sarvam/chat";
import { isMock } from "../sarvam/config";
import { decide } from "../sarvam/decisions";
import { hasChatFixture, setChatFixture } from "../sarvam/mock";
import { transcribe, STT_REST_MAX_SECONDS } from "../sarvam/stt";
import {
  MOOD_LEVELS,
  WORD_CARD_SCHEMA,
  WORD_CARD_SCHEMA_NAME,
  buildWordRecord,
  checkExtraction,
  wordCardPrompt,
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
const MOCK_READING = {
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
};

export async function processWord(input: {
  audio: Uint8Array;
  mime: string;
  /** Length of the clip, measured where it was recorded. */
  seconds: number;
  from: Member;
  to: Member;
  now?: Date;
}): Promise<WordRecord> {
  const now = input.now ?? new Date();
  const started = Date.now();
  const id = newWordId(input.from.id, now);
  const seconds = Math.min(Math.ceil(input.seconds), STT_REST_MAX_SECONDS);

  const heard = await transcribe({
    file: new File([new Uint8Array(input.audio)], `${id}.${audioExtension(input.mime)}`, {
      type: baseType(input.mime),
    }),
    seconds,
    language: input.from.lang,
    // Her words go on the card in her own script, so English words she uses
    // are written the way she would write them ("ఫోన్", not "phone").
    mode: "transcribe",
    keyterms: [input.to.name.en, input.from.place.en],
    note: `word ${id}`,
  });
  const transcript = heard.transcript.trim();
  if (transcript === "") throw new NothingHeardError();
  const hearMs = Date.now() - started;

  if (isMock() && !hasChatFixture(WORD_CARD_SCHEMA_NAME)) {
    setChatFixture(WORD_CARD_SCHEMA_NAME, MOCK_READING);
  }

  const prompt = wordCardPrompt({ from: input.from, to: input.to, transcript, now });
  const readStarted = Date.now();
  const [reading, weighed] = await Promise.all([
    chatJson<unknown>({
      ...prompt,
      schemaName: WORD_CARD_SCHEMA_NAME,
      schema: WORD_CARD_SCHEMA,
      maxTokens: 4000,
      note: `word ${id}`,
    }),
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

  let extraction;
  try {
    extraction = checkExtraction(reading);
  } catch (error) {
    // Keep what came back: an unreadable reply is how prompts get fixed.
    console.error(`Unreadable reading for ${id}:`, JSON.stringify(reading)?.slice(0, 1500));
    throw error;
  }

  const record = buildWordRecord({
    id,
    from: input.from,
    to: input.to,
    transcript,
    durationSec: input.seconds,
    extraction,
    urgentProbability: weighed.urgent.type === "noul" ? weighed.urgent.noul : undefined,
    moodScore: weighed.mood.type === "score" ? weighed.mood.score : undefined,
    now,
    audioType: baseType(input.mime),
  });
  record.timings = { hearMs, readMs, totalMs: Date.now() - started };
  return record;
}
