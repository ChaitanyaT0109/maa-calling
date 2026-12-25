/**
 * Bulbul reads a family's reply aloud, in a voice of the elder's language
 * and a little slower than normal speech.
 */
import { heardLang, scriptTag, speechCode, type SpeechLang } from "../i18n/languages";
import { speak } from "../sarvam/tts";
import { REPLY_PACE, REPLY_VOICES } from "../sarvam/voices";

export async function readAloud(text: string, into: SpeechLang, note: string): Promise<Uint8Array> {
  const [clip] = await speak({
    text,
    language: speechCode(into),
    speaker: REPLY_VOICES[into],
    pace: REPLY_PACE,
    note,
  });
  if (!clip) throw new Error("There was nothing to read aloud.");
  return new Uint8Array(clip.audio);
}

/**
 * The language a reply is written in, read off its script. Used when a reply
 * has to be read aloud later and only its text is known. Hindi and Marathi
 * share a script, so a Marathi reply read this way gets the Hindi voice.
 */
export function languageOf(text: string): SpeechLang {
  return heardLang(scriptTag(text));
}
