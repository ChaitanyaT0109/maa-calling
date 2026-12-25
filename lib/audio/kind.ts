/** File extensions for the audio types a phone or browser is likely to send. */
const EXTENSIONS: Record<string, string> = {
  "audio/wav": "wav",
  "audio/x-wav": "wav",
  "audio/wave": "wav",
  "audio/webm": "webm",
  "audio/ogg": "ogg",
  "audio/mp4": "m4a",
  "audio/mpeg": "mp3",
  "audio/aac": "aac",
};

/** "audio/webm;codecs=opus" to "audio/webm". */
export function baseType(mime: string): string {
  return mime.split(";")[0].trim().toLowerCase();
}

/** "audio/webm;codecs=opus" to "webm". */
export function audioExtension(mime: string): string {
  return EXTENSIONS[baseType(mime)] ?? "webm";
}
