/**
 * Words from home.
 *
 *   POST  a voice clip an elder left (multipart: audio, from, seconds).
 *         It goes through the pipeline and comes back as a call card.
 *   GET   the newest word, so an open family page can notice an arrival.
 */
import { connection } from "next/server";
import { wavSeconds } from "@/lib/audio/wav";
import { baseType } from "@/lib/audio/kind";
import { family, memberById } from "@/lib/fixtures/family";
import { NothingHeardError, processWord } from "@/lib/pipeline/processWord";
import { ExtractionError } from "@/lib/pipeline/wordCard";
import { BudgetError } from "@/lib/sarvam/ledger";
import { STT_REST_MAX_SECONDS } from "@/lib/sarvam/stt";
import { getStore } from "@/lib/store";

const MAX_BYTES = 6 * 1024 * 1024;
const MIN_SECONDS = 1;

/** One clip at a time: each one spends credits. */
let busy = false;

function problem(status: number, error: string, detail?: string) {
  return Response.json({ error, detail }, { status });
}

export async function POST(request: Request) {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return problem(400, "bad_request", "Send the clip as multipart form data.");
  }

  const audio = form.get("audio");
  const fromId = String(form.get("from") ?? "");
  const from = family.members.find((member) => member.id === fromId && member.role === "elder");
  if (!(audio instanceof File) || audio.size === 0) {
    return problem(400, "no_audio", "The form needs an audio file.");
  }
  if (!from) return problem(400, "unknown_elder", `Nobody here is called "${fromId}".`);
  if (audio.size > MAX_BYTES) return problem(413, "too_large", "The clip is over 6 MB.");

  const bytes = new Uint8Array(await audio.arrayBuffer());
  const mime = baseType(audio.type || "audio/webm");

  let seconds = Number(form.get("seconds"));
  if (!Number.isFinite(seconds) || seconds <= 0) {
    try {
      seconds = wavSeconds(bytes);
    } catch {
      return problem(400, "no_length", "Say how long the clip is, in seconds.");
    }
  }
  if (seconds < MIN_SECONDS) return problem(422, "nothing_heard");
  if (seconds > STT_REST_MAX_SECONDS) {
    return problem(413, "too_long", `Clips can be up to ${STT_REST_MAX_SECONDS} seconds.`);
  }

  if (busy) return problem(429, "busy", "Another word is being read. Try again in a moment.");
  busy = true;
  try {
    const record = await processWord({
      audio: bytes,
      mime,
      seconds,
      from,
      to: memberById(String(form.get("to") ?? family.you.id)),
    });
    await getStore().addWord(record, bytes);
    return Response.json({ id: record.id, word: record });
  } catch (error) {
    if (error instanceof NothingHeardError) return problem(422, "nothing_heard");
    if (error instanceof BudgetError) return problem(402, "budget", error.message);
    if (error instanceof ExtractionError) return problem(502, "unreadable", error.message);
    console.error("Word pipeline failed:", error);
    return problem(502, "failed", error instanceof Error ? error.message : "Unknown error");
  } finally {
    busy = false;
  }
}

export async function GET() {
  await connection();
  return Response.json({ latest: await getStore().latest() });
}
