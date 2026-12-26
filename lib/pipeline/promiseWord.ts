/**
 * The sentence that carries a promise: "I will call you on Sunday at 6 in the
 * evening."
 *
 * The time in it is never left to a model. In the five languages the app's
 * rules can word a call time in (lib/rules/callTime.ts) the whole sentence is
 * built here. For the other six she can speak, the English sentence is given
 * to Mayura, as any reply is.
 */
import type { ReadbackLang } from "../rules/callTime";
import type { SpeechLang } from "../i18n/languages";

type Readback = Record<ReadbackLang, string>;

const MADE_HERE = {
  en: "en-IN",
  hi: "hi-IN",
  te: "te-IN",
  ta: "ta-IN",
  kn: "kn-IN",
} as const satisfies Partial<Record<SpeechLang, ReadbackLang>>;

export function madeByRule(lang: SpeechLang): lang is keyof typeof MADE_HERE {
  return lang in MADE_HERE;
}

/**
 * The promise in one of the five languages the rules can word a time in.
 * Hindi verbs follow the speaker, so who is promising matters there.
 */
export function promiseSentence(
  lang: keyof typeof MADE_HERE,
  readback: Readback,
  by?: "male" | "female",
): string {
  const when = readback[MADE_HERE[lang]];
  switch (lang) {
    case "en":
      return `I will call you ${when}.`;
    case "hi":
      return `मैं ${when} फ़ोन ${by === "female" ? "करूँगी" : "करूँगा"}।`;
    case "te":
      return `నేను ${when} ఫోన్ చేస్తాను.`;
    case "ta":
      return `நான் ${when} போன் செய்கிறேன்.`;
    case "kn":
      return `ನಾನು ${when} ಫೋನ್ ಮಾಡುತ್ತೇನೆ.`;
  }
}
