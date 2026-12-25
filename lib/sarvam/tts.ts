/**
 * Bulbul: text to speech.
 *
 * Two voices of the product use it:
 *   - plain speech, for relayed messages (fast model), and
 *   - performed speech, for the Sunday family bulletin. That uses the
 *     expressive model named in SARVAM_TTS_MODEL when one is configured,
 *     and otherwise falls back to the fast model with stage directions removed.
 *
 * Audio is cached by a hash of the request, so a line is paid for once.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { SarvamAIClient } from "sarvamai";
import {
  MODELS,
  SARVAM_BASE_URL,
  apiKey,
  expressiveTtsModel,
  isMock,
  type Lang,
} from "./config";
import { metered, sarvam } from "./client";
import { silentWav } from "./mock";
import { ttsCost } from "./prices";
import { splitBySentence } from "../text/split";

type ConvertRequest = Parameters<SarvamAIClient["textToSpeech"]["convert"]>[0];

/** The fast model takes 2,500 characters per request; stay under it. */
export const PLAIN_CHUNK_CHARS = 2000;
/** The expressive model takes 500 characters per request, directions included. */
export const EXPRESSIVE_CHUNK_CHARS = 450;
const EXPRESSIVE_TIMEOUT_MS = 90_000;

export interface Clip {
  audio: Buffer;
  text: string;
  cached: boolean;
  requestId?: string;
  warnings?: string[];
}

export interface SpeakInput {
  text: string;
  language: Lang;
  speaker: string;
  /** Speed, 0.5 to 2.0. */
  pace?: number;
  /** Ask for a performed reading (bulletin). */
  expressive?: boolean;
  /** WAV by default; MP3 for clips that are kept and served to browsers. */
  codec?: "wav" | "mp3";
  note?: string;
}

/**
 * Stage directions are written inline, as <feeling> before a sentence or
 * [SOUND] at a pause. A model that does not perform them would read them
 * aloud, so they are removed before plain speech.
 */
export function stripStageDirections(text: string): string {
  return text
    .replace(/<\/?[a-z]+>/g, "")
    .replace(/\[[A-Z]+\]/g, "")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\s+([,.!?।])/g, "$1")
    .trim();
}

export async function speak(input: SpeakInput): Promise<Clip[]> {
  const expressiveModel = input.expressive ? expressiveTtsModel() : undefined;
  const model = expressiveModel ?? MODELS.tts;
  const text = expressiveModel
    ? input.text.trim()
    : stripStageDirections(input.text);
  const limit = expressiveModel ? EXPRESSIVE_CHUNK_CHARS : PLAIN_CHUNK_CHARS;

  const clips: Clip[] = [];
  for (const chunk of splitBySentence(text, limit)) {
    clips.push(await speakChunk(chunk, model, Boolean(expressiveModel), input));
  }
  return clips;
}

async function speakChunk(
  text: string,
  model: string,
  expressive: boolean,
  input: SpeakInput,
): Promise<Clip> {
  if (isMock()) return { audio: silentWav(), text, cached: false };

  const file = cachePath(model, text, input);
  if (fs.existsSync(file)) {
    return { audio: fs.readFileSync(file), text, cached: true };
  }

  const clip = await metered<Clip>(
    {
      product: "tts",
      model: expressive ? "expressive" : model,
      estimate: ttsCost(text.length),
      note: input.note,
    },
    async () => {
      const made = expressive
        ? await requestExpressive(text, model, input)
        : await requestPlain(text, input);
      return {
        result: { ...made, text, cached: false },
        units: text.length,
        unit: "chars",
        credits: ttsCost(text.length),
      };
    },
  );

  try {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, clip.audio);
  } catch {
    // A host with a read-only disk still gets its audio; it just is not kept.
  }
  return clip;
}

async function requestPlain(
  text: string,
  input: SpeakInput,
): Promise<Pick<Clip, "audio" | "requestId">> {
  const response = await sarvam().textToSpeech.convert({
    text,
    language_code: input.language,
    speaker: input.speaker as ConvertRequest["speaker"],
    model: MODELS.tts,
    pace: input.pace,
    output_audio_codec: input.codec ?? "wav",
  });
  return {
    audio: decodeAudio(response.audios),
    requestId: response.request_id ?? undefined,
  };
}

/**
 * The expressive model is called over plain HTTP because its ID is supplied
 * by the environment and is not part of the SDK's typed model list.
 */
async function requestExpressive(
  text: string,
  model: string,
  input: SpeakInput,
): Promise<Pick<Clip, "audio" | "requestId" | "warnings">> {
  const response = await fetch(`${SARVAM_BASE_URL}/text-to-speech`, {
    method: "POST",
    headers: {
      "api-subscription-key": apiKey(),
      "content-type": "application/json",
    },
    body: JSON.stringify({
      text,
      language_code: input.language,
      speaker: input.speaker,
      model,
      pace: input.pace,
      output_audio_codec: input.codec ?? "wav",
    }),
    signal: AbortSignal.timeout(EXPRESSIVE_TIMEOUT_MS),
  });

  if (!response.ok) {
    const detail = (await response.text()).slice(0, 400);
    throw new Error(
      `Expressive text to speech failed with ${response.status}: ${detail}`,
    );
  }

  const body = (await response.json()) as {
    request_id?: string;
    audios?: string[];
    warnings?: unknown[];
  };
  return {
    audio: decodeAudio(body.audios),
    requestId: body.request_id,
    warnings: body.warnings?.map((w) =>
      typeof w === "string" ? w : JSON.stringify(w),
    ),
  };
}

function decodeAudio(audios: string[] | undefined): Buffer {
  const first = audios?.[0];
  if (!first) throw new Error("Text to speech returned no audio.");
  return Buffer.from(first, "base64");
}

function cachePath(model: string, text: string, input: SpeakInput): string {
  const key = crypto
    .createHash("sha256")
    .update(
      JSON.stringify([
        model,
        input.language,
        input.speaker,
        input.pace ?? 1,
        text,
        ...(input.codec === "mp3" ? ["mp3"] : []),
      ]),
    )
    .digest("hex");
  return path.join(process.cwd(), ".cache", "tts", `${key}.${input.codec ?? "wav"}`);
}
