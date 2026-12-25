/**
 * Dictate: speech turned into text a person would send.
 *
 * Saaras and Dictate do different jobs here, on purpose. An elder's message
 * goes through Saaras and stays exactly as she said it. A family member's
 * reply goes through Dictate, which takes out the "um"s and false starts and
 * adds punctuation, because that text is about to be translated and read
 * aloud to her.
 */
import type { SarvamAIClient } from "sarvamai";
import { isMock, type Lang } from "./config";
import { metered, sarvam } from "./client";
import { dictateCost } from "./prices";

type DictateRequest = Parameters<SarvamAIClient["dictate"]["transcribe"]>[0];

export const DICTATE_MAX_SECONDS = 30;

/** Kept short and plain: it is read by the model that tidies the text. */
export const REPLY_RULES =
  "This is a short spoken message from a family member to their mother, father or grandparent. Keep the speaker's own words and warmth, in the first person. Remove fillers, repeats and false starts. Do not add anything that was not said. Do not translate.";

export interface Dictation {
  /** The finished text, ready to send. */
  text: string;
  /** What was heard, unchanged. */
  transcript: string;
  /** False when Dictate could not tidy it and returned the raw transcript. */
  tidied: boolean;
  language?: string;
}

/** What mock mode hears and returns, so the path runs for free. */
export const MOCK_DICTATION: Dictation = {
  text: "Amma, exams went well. I will call you on Sunday evening.",
  transcript: "umm Amma so exams went well I I will call you on Sunday evening okay",
  tidied: true,
  language: "en-IN",
};

export async function dictate(input: {
  file: DictateRequest["file"];
  /** Clip length, used for the limit check and the cost. */
  seconds: number;
  /** Leave out to let Dictate detect the language. */
  language?: Lang;
  /** Names it should spell correctly: the people in the family. */
  names?: string[];
  note?: string;
}): Promise<Dictation> {
  if (input.seconds > DICTATE_MAX_SECONDS) {
    throw new Error(`Clip is ${input.seconds}s; Dictate takes up to ${DICTATE_MAX_SECONDS}s at a time.`);
  }
  if (isMock()) return MOCK_DICTATION;

  const names = [...new Set((input.names ?? []).map((name) => name.trim()).filter(Boolean))];
  return metered<Dictation>(
    {
      product: "dictate",
      model: "dictate",
      estimate: dictateCost(input.seconds),
      note: input.note,
    },
    async () => {
      const response = await sarvam().dictate.transcribe({
        file: input.file,
        language_code: (input.language ?? "auto") as DictateRequest["language_code"],
        // Her language in its own script, English words in Latin letters:
        // the way people really write to family.
        mode: "codemix",
        style: { preset: "clean", rules: REPLY_RULES },
        vocabulary: names.length > 0 ? names.slice(0, 50).map((word) => ({ word })) : undefined,
      });
      const seconds = response.usage?.audio_duration_s ?? input.seconds;
      return {
        result: {
          text: response.text.trim(),
          transcript: response.transcript.trim(),
          tidied: response.degraded == null,
          language: response.language_code ?? undefined,
        },
        units: seconds,
        unit: "seconds",
        credits: dictateCost(seconds),
      };
    },
  );
}
