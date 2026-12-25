/**
 * Languages, in one place.
 *
 * There are two different language choices in a family:
 *   1. the language an elder speaks, which the operator speaks back, and
 *   2. the language each family member reads in.
 * They are independent. Amma can speak Telugu while one grandchild reads her
 * words in English and another in Hindi.
 *
 * Sarvam can hold a full conversation (hear, speak, translate in an everyday
 * register) in the eleven languages listed in OPERATOR_LANGUAGES: ten Indian
 * languages and English. An elder can speak any of them (SPEECH_LANGS), and
 * her own screen is written in all eleven. The family's screens are written
 * in the five in UI_LANGS; adding another is one new file in
 * lib/i18n/strings plus one entry here.
 */
import type { Lang } from "../sarvam/config";

export const UI_LANGS = ["en", "hi", "te", "ta", "kn"] as const;
export type UiLang = (typeof UI_LANGS)[number];

export const DEFAULT_UI_LANG: UiLang = "en";

export function isUiLang(value: string): value is UiLang {
  return (UI_LANGS as readonly string[]).includes(value);
}

/** A piece of text in every interface language. */
export type Localized = Record<UiLang, string>;

export interface LanguageInfo {
  /** Sarvam's code for the language. */
  code: Lang;
  /** Short tag for the HTML lang attribute. */
  tag: string;
  /** Name in English. */
  name: string;
  /** Name in the language itself, as shown in the language menu. */
  nativeName: string;
}

/** Every language the operator can speak, in the order shown to people. */
export const OPERATOR_LANGUAGES: LanguageInfo[] = [
  { code: "en-IN", tag: "en", name: "English", nativeName: "English" },
  { code: "hi-IN", tag: "hi", name: "Hindi", nativeName: "हिन्दी" },
  { code: "te-IN", tag: "te", name: "Telugu", nativeName: "తెలుగు" },
  { code: "ta-IN", tag: "ta", name: "Tamil", nativeName: "தமிழ்" },
  { code: "kn-IN", tag: "kn", name: "Kannada", nativeName: "ಕನ್ನಡ" },
  { code: "ml-IN", tag: "ml", name: "Malayalam", nativeName: "മലയാളം" },
  { code: "mr-IN", tag: "mr", name: "Marathi", nativeName: "मराठी" },
  { code: "bn-IN", tag: "bn", name: "Bengali", nativeName: "বাংলা" },
  { code: "gu-IN", tag: "gu", name: "Gujarati", nativeName: "ગુજરાતી" },
  { code: "pa-IN", tag: "pa", name: "Punjabi", nativeName: "ਪੰਜਾਬੀ" },
  { code: "od-IN", tag: "or", name: "Odia", nativeName: "ଓଡ଼ିଆ" },
];

const UI_TO_SARVAM: Record<UiLang, Lang> = {
  en: "en-IN",
  hi: "hi-IN",
  te: "te-IN",
  ta: "ta-IN",
  kn: "kn-IN",
};

export function sarvamCode(lang: UiLang): Lang {
  return UI_TO_SARVAM[lang];
}

/** The interface language closest to a Sarvam language, or English. */
export function uiLangFor(code: Lang): UiLang {
  const found = UI_LANGS.find((lang) => UI_TO_SARVAM[lang] === code);
  return found ?? DEFAULT_UI_LANG;
}

export function languageInfo(lang: UiLang): LanguageInfo {
  const info = OPERATOR_LANGUAGES.find((l) => l.code === UI_TO_SARVAM[lang]);
  if (!info) throw new Error(`No language info for "${lang}"`);
  return info;
}

/**
 * Every language an elder can speak to the operator in. The first five are
 * the reading languages; the rest are the other Indian languages Sarvam's
 * speech, translation and voice products all cover.
 */
export const SPEECH_LANGS = [
  "en", "hi", "te", "ta", "kn", "ml", "mr", "bn", "gu", "pa", "od",
] as const;
export type SpeechLang = (typeof SPEECH_LANGS)[number];

export function isSpeechLang(value: string): value is SpeechLang {
  return (SPEECH_LANGS as readonly string[]).includes(value);
}

/** Sarvam's code for a spoken language: "ml" is "ml-IN". */
export function speechCode(lang: SpeechLang): Lang {
  return `${lang}-IN`;
}

/** The spoken language behind one of Sarvam's codes. */
export function speechLangFor(code: Lang): SpeechLang {
  const short = code.slice(0, 2);
  return isSpeechLang(short) ? short : DEFAULT_UI_LANG;
}

/**
 * The spoken language behind a code Saaras reports after listening, or
 * English when it reports one the operator does not speak. Saaras writes
 * Odia as "od-IN" on some routes and "or-IN" on others.
 */
export function heardLang(code: string | undefined): SpeechLang {
  const short = (code ?? "").slice(0, 2).toLowerCase();
  if (short === "or") return "od";
  return isSpeechLang(short) ? short : DEFAULT_UI_LANG;
}

const SCRIPT_TAGS: [number, number, string][] = [
  [0x0900, 0x097f, "hi"],
  [0x0980, 0x09ff, "bn"],
  [0x0a00, 0x0a7f, "pa"],
  [0x0a80, 0x0aff, "gu"],
  [0x0b00, 0x0b7f, "or"],
  [0x0b80, 0x0bff, "ta"],
  [0x0c00, 0x0c7f, "te"],
  [0x0c80, 0x0cff, "kn"],
  [0x0d00, 0x0d7f, "ml"],
];

/**
 * An HTML language tag for a piece of text, read off the script it is in,
 * so the browser picks the right font and line breaking. English when the
 * text has no Indian script. Hindi and Marathi share a script.
 */
export function scriptTag(text: string): string {
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0;
    const found = SCRIPT_TAGS.find(([low, high]) => code >= low && code <= high);
    if (found && code !== 0x0964 && code !== 0x0965) return found[2];
  }
  return "en";
}

export function speechInfo(lang: SpeechLang): LanguageInfo {
  const info = OPERATOR_LANGUAGES.find((l) => l.code === speechCode(lang));
  if (!info) throw new Error(`No language info for "${lang}"`);
  return info;
}
