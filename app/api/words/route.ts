/**
 * Words from home.
 *
 *   POST  a voice clip an elder left (multipart: audio, from, seconds, and
 *         lang, the language of the page she spoke on).
 *         It goes through the pipeline and comes back as a call card.
 *   GET   the newest word, so an open family page can notice an arrival.
 */
import { wavSeconds } from "@/lib/audio/wav";
import { baseType } from "@/lib/audio/kind";
import { lineFor, openLineFor, whoIs } from "@/lib/auth/session";
import { may } from "@/lib/auth/who";
import { familyFor } from "@/lib/family/resolve";
import { isSpeechLang } from "@/lib/i18n";
import { NothingHeardError, processWord } from "@/lib/pipeline/processWord";
import { ExtractionError } from "@/lib/pipeline/wordCard";
import { BudgetError } from "@/lib/sarvam/ledger";
import { STT_REST_MAX_SECONDS } from "@/lib/sarvam/stt";
import { getStore } from "@/lib/store";
import { factsToOffer, MEMORY_RULES } from "@/lib/rules/memory";
import { needsOf } from "@/lib/store/shared";

/** Hosts cap a request at about 4.5 MB; thirty seconds of speech is far under this. */
const MAX_BYTES = 4 * 1024 * 1024;
const MIN_SECONDS = 1;
/** One line can leave this many words in ten minutes. More than that is not a person talking. */
const WORDS_PER_WINDOW = 8;
const WINDOW_MS = 10 * 60 * 1000;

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

  // In a real family only her own device can speak for her. In the sample
  // family a visitor stands in for whichever elder the page names.
  const who = await whoIs();
  if (!may(who, "leave-word")) return problem(403, "not_allowed", "Only her own phone can leave word.");
  const family = await familyFor(who);

  const audio = form.get("audio");
  const fromId = who.kind === "member" ? who.member.id : String(form.get("from") ?? "");
  const from = family.elders.find((member) => member.id === fromId);
  if (!(audio instanceof File) || audio.size === 0) {
    return problem(400, "no_audio", "The form needs an audio file.");
  }
  if (!from) return problem(400, "unknown_elder", `Nobody here is called "${fromId}".`);
  const lang = String(form.get("lang") ?? "");
  if (lang !== "" && !isSpeechLang(lang)) {
    return problem(400, "unknown_language", `The operator does not speak "${lang}".`);
  }
  if (audio.size > MAX_BYTES) return problem(413, "too_large", "The clip is over 4 MB.");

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

  const store = getStore();
  const line = await openLineFor(who);
  if ((await store.wordsSince(line, new Date(Date.now() - WINDOW_MS))) >= WORDS_PER_WINDOW) {
    return problem(429, "slow_down", "That is a lot of messages. Try again in a few minutes.");
  }

  if (busy) return problem(429, "busy", "Another word is being read. Try again in a moment.");
  busy = true;
  try {
    // What she said in earlier messages on this line, for the card to remember.
    // If it cannot be read, her word still goes through, just without it.
    const now = new Date();
    const since = new Date(now.getTime() - MEMORY_RULES.days * 24 * 60 * 60 * 1000);
    const kept = await store.rememberedBy(line, from.id, since).catch((error) => {
      console.error("Earlier facts could not be read:", error);
      return [];
    });
    const sample = (family.base.pastFacts ?? [])
      .filter((fact) => fact.fromId === from.id)
      .map((fact) => ({ text: fact.text, at: new Date(now.getTime() - fact.daysAgo * 24 * 60 * 60 * 1000).toISOString() }));
    const record = await processWord({
      now,
      earlier: factsToOffer([...kept, ...sample], now),
      audio: bytes,
      mime,
      seconds,
      from,
      to: family.you,
      // English is where everyone starts, so that page does not assume the
      // language: Saaras works it out. A page in her own language trusts it.
      spoken: lang === "" ? undefined : lang === "en" ? "detect" : lang,
    });
    await store.addWord(line, record, bytes);
    // Things she said she needs are kept as their own records, so they can be ticked off.
    await store.addNeeds(line, needsOf(record)).catch((error) => console.error("Her needs could not be kept:", error));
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

export async function GET(request: Request) {
  const who = await whoIs();
  if (!may(who, "read-family")) return problem(403, "not_allowed");
  const store = getStore();
  const line = await lineFor(who);
  // A page showing word that is still on its way to her also asks whether she has heard it.
  const waiting = (new URL(request.url).searchParams.get("heard") ?? "").split(",").filter(Boolean).slice(0, 5);
  const [latest, heard] = await Promise.all([store.latest(line), store.heardAmong(line, waiting)]);
  return Response.json({ latest, heard });
}
