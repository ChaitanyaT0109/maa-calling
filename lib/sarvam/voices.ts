/**
 * The voice that reads a family's reply aloud to an elder, one for each
 * language she can speak. These are Bulbul's own voices for that language,
 * so each one sounds native.
 *
 * Every voice here was used to speak a test sentence on 25 Dec 2026, and
 * Saaras wrote each sentence back correctly. How warm each one sounds has
 * not been judged by a native speaker.
 */
import type { SpeechLang } from "../i18n/languages";

export const REPLY_VOICES: Record<SpeechLang, string> = {
  en: "ritu_en_reels",
  hi: "roopa_hi_companion",
  te: "kavitha_te_narration",
  ta: "nila_ta_customer",
  kn: "chaitra_kn_narration",
  ml: "anagha_ml_companion",
  mr: "neha_mr_narration",
  bn: "roopa_bn_conversational",
  gu: "pooja_gu_customer",
  pa: "anand_pa_customer",
  od: "barsha_or_stories",
};

/**
 * The voice of the Sunday family radio, one presenter for each language the
 * family page reads in. These are narration voices, which carry a performed
 * reading better than the everyday ones above.
 */
export const RADIO_VOICES: Record<"en" | "hi" | "te" | "ta" | "kn", string> = {
  en: "simran_en_narration",
  hi: "simran_hi_narration",
  te: "kavitha_te_narration",
  ta: "gokul_ta_narration",
  kn: "chaitra_kn_narration",
};

/** A little slower than normal speech: this is read to a parent or grandparent. */
export const REPLY_PACE = 0.9;
