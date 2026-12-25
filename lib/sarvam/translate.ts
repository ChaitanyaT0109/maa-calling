/**
 * Mayura: translation between Telugu, Hindi and English.
 * Colloquial mode is the default because a message from a grandchild should
 * sound like the family talking, not like a government notice.
 */
import type { SarvamAI } from "sarvamai";
import { MODELS, isMock, type Lang } from "./config";
import { metered, sarvam } from "./client";
import { mockTranslation } from "./mock";
import { translateCost } from "./prices";
import { splitBySentence } from "../text/split";

/** mayura:v1 accepts 1,000 characters per request; stay under it. */
export const TRANSLATE_CHUNK_CHARS = 900;

export type TranslateMode = SarvamAI.TranslateMode;

export async function translate(input: {
  text: string;
  /** Leave out to let Mayura detect the source language. */
  from?: Lang;
  to: Lang;
  mode?: TranslateMode;
  /**
   * Whether the writer is a man or a woman. Hindi, Marathi, Punjabi and
   * Gujarati change the verb with it ("करूँगा" or "करूँगी"), so a son's
   * message must not come out in a daughter's words.
   */
  writer?: "male" | "female";
  note?: string;
}): Promise<string> {
  const text = input.text.trim();
  if (text === "") return "";
  if (input.from === input.to) return text;
  if (isMock()) return mockTranslation(text, input.to);

  const chunks = splitBySentence(text, TRANSLATE_CHUNK_CHARS);
  const translated: string[] = [];

  for (const chunk of chunks) {
    const piece = await metered<string>(
      {
        product: "translate",
        model: MODELS.translate,
        estimate: translateCost(chunk.length),
        note: input.note,
      },
      async () => {
        const response = await sarvam().text.translate({
          input: chunk,
          source_language_code: input.from ?? "auto",
          target_language_code: input.to,
          model: MODELS.translate,
          mode: input.mode ?? "modern-colloquial",
          speaker_gender: input.writer === "male" ? "Male" : input.writer === "female" ? "Female" : undefined,
        });
        return {
          result: response.translated_text,
          units: chunk.length,
          unit: "chars",
          credits: translateCost(chunk.length),
        };
      },
    );
    translated.push(piece);
  }
  return translated.join(" ");
}
