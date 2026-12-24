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
 * register) in the eleven languages listed in OPERATOR_LANGUAGES. The
 * interface itself is written in the five in UI_LANGS; adding another is one
 * new file in lib/i18n/strings plus one entry here.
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
