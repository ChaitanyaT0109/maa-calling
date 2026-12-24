/**
 * Saaras: speech to text for short clips (the REST API takes up to 30 seconds).
 * Code-mixed mode keeps English words in Latin script inside Telugu or Hindi
 * speech, which is how families actually talk.
 */
import type { SarvamAIClient } from "sarvamai";
import { MODELS, isMock, type Lang } from "./config";
import { metered, sarvam } from "./client";
import { MOCK_TRANSCRIPT } from "./mock";
import { sttCost } from "./prices";

type TranscribeRequest = Parameters<
  SarvamAIClient["speechToText"]["transcribe"]
>[0];

export type AudioFile = TranscribeRequest["file"];
export type SttMode = NonNullable<TranscribeRequest["mode"]>;

export const STT_REST_MAX_SECONDS = 30;

export interface Transcription {
  transcript: string;
  language?: string;
  requestId?: string;
}

export async function transcribe(input: {
  file: AudioFile;
  /** Clip length, used for the limit check and the cost. */
  seconds: number;
  /** Leave out to let Saaras detect the language. */
  language?: Lang;
  mode?: SttMode;
  /** Names and words Saaras should listen for, up to 50. */
  keyterms?: string[];
  note?: string;
}): Promise<Transcription> {
  if (input.seconds > STT_REST_MAX_SECONDS) {
    throw new Error(
      `Clip is ${input.seconds}s; the REST API takes up to ${STT_REST_MAX_SECONDS}s. Use the batch API for longer audio.`,
    );
  }
  if (isMock()) {
    return { transcript: MOCK_TRANSCRIPT, language: input.language ?? "te-IN" };
  }

  return metered<Transcription>(
    {
      product: "stt",
      model: MODELS.stt,
      estimate: sttCost(input.seconds),
      note: input.note,
    },
    async () => {
      const response = await sarvam().speechToText.transcribe({
        file: input.file,
        model: MODELS.stt,
        mode: input.mode ?? "codemix",
        language_code: (input.language ??
          "unknown") as TranscribeRequest["language_code"],
        keyterms: input.keyterms?.slice(0, 50),
      });
      return {
        result: {
          transcript: response.transcript,
          language: response.language_code ?? undefined,
          requestId: response.request_id ?? undefined,
        },
        units: input.seconds,
        unit: "seconds",
        credits: sttCost(input.seconds),
      };
    },
  );
}
