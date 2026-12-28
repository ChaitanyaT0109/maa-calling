/**
 * One place for every Sarvam setting the app reads.
 * Keys and limits come from the environment; nothing secret lives in the repo.
 */

/**
 * The eleven languages every Sarvam product used here can hear, speak and
 * translate: speech to text, text to speech, Mayura and Voice Agents.
 * (Speech to text alone understands 23.)
 */
export type Lang =
  | "en-IN"
  | "hi-IN"
  | "te-IN"
  | "ta-IN"
  | "kn-IN"
  | "ml-IN"
  | "mr-IN"
  | "bn-IN"
  | "gu-IN"
  | "pa-IN"
  | "od-IN";

export const SARVAM_BASE_URL = "https://api.sarvam.ai";

/** Model IDs, set explicitly on every call as the Sarvam docs ask. */
export const MODELS = {
  /** Sarvam 105B: structured extraction and bulletin scripts. */
  chat: "sarvam-105b",
  /**
   * Token Factory: an open-weight model (Gemma 4) that reads a message when
   * Sarvam 105B's own reading cannot be used. Same key, same credits.
   */
  backupChat: "gemma4",
  /** Sarvam Prism: calibrated yes/no, choice and score answers. */
  decisions: "sarvam-prism",
  /** Saaras: speech to text, including code-mixed speech. */
  stt: "saaras:v4",
  /** Mayura: translation with colloquial and code-mixed modes. */
  translate: "mayura:v1",
  /** Bulbul: fast text to speech. */
  tts: "bulbul:v4-flash",
} as const;

export function env(name: string): string | undefined {
  const value = process.env[name];
  return value && value.trim() !== "" ? value.trim() : undefined;
}

export function envNumber(name: string, fallback: number): number {
  const raw = env(name);
  if (raw === undefined) return fallback;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) {
    throw new Error(`${name} must be a number, got "${raw}"`);
  }
  return parsed;
}

export function apiKey(): string {
  const key = env("SARVAM_API_KEY");
  if (!key) {
    throw new Error(
      "SARVAM_API_KEY is not set. Copy .env.example to .env.local and add your key, or set SARVAM_MOCK=1 to run without one.",
    );
  }
  return key;
}

/** Mock mode returns recorded fixtures and never calls Sarvam, so it costs nothing. */
export function isMock(): boolean {
  return env("SARVAM_MOCK") === "1";
}

/**
 * Optional expressive text-to-speech model used for the Sunday bulletin.
 * It is read from the environment only. When it is not set, the bulletin
 * falls back to the fast model with performance tags removed.
 */
export function expressiveTtsModel(): string | undefined {
  return env("SARVAM_TTS_MODEL");
}
