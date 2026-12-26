/**
 * What she told the operator.
 *
 *   POST  both sides of a talk as text (multipart: said, from, lang, ref,
 *         seconds, and her side of the sound if her browser kept it).
 *         Her lines go down the same path as a word left on the dial: the
 *         105B reading, her needs, what her card remembers. The operator's
 *         lines are context only. The card is marked as told to the operator.
 *
 * A talk gives one card: the card's id is made from the talk's reference,
 * and the reference has to be one this server gave out today on this line.
 */
import { baseType } from "@/lib/audio/kind";
import { openLineFor, sameOrigin, whoIs } from "@/lib/auth/session";
import { may } from "@/lib/auth/who";
import { earlierFor } from "@/lib/family/earlier";
import { familyFor } from "@/lib/family/resolve";
import { isSpeechLang } from "@/lib/i18n";
import { wasStarted } from "@/lib/operator/budget";
import { OPERATOR_LANGS, operatorMode, operatorRules } from "@/lib/operator/config";
import { NothingHeardError, readSaid } from "@/lib/pipeline/processWord";
import { ExtractionError } from "@/lib/pipeline/wordCard";
import { splitTalk } from "@/lib/rules/operator";
import { BudgetError } from "@/lib/sarvam/ledger";
import { defaultMeter } from "@/lib/sarvam/meter";
import { getStore } from "@/lib/store";
import { needsOf } from "@/lib/store/shared";

const MAX_BYTES = 4 * 1024 * 1024;
const MOST_LINES = 60;
const MOST_CHARS = 1500;
const WORDS_PER_WINDOW = 8;
const WINDOW_MS = 10 * 60 * 1000;

const problem = (status: number, error: string) => Response.json({ error }, { status });

export async function POST(request: Request) {
  if (!sameOrigin(request)) return problem(403, "not_allowed");
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return problem(400, "bad_request");
  }
  const who = await whoIs();
  if (!may(who, "leave-word")) return problem(403, "not_allowed");
  const mode = operatorMode();
  if (mode === "off") return problem(404, "off");
  const family = await familyFor(who);
  const fromId = who.kind === "member" ? who.member.id : String(form.get("from") ?? "");
  const from = family.elders.find((member) => member.id === fromId);
  if (!from) return problem(400, "unknown_elder");
  const lang = String(form.get("lang") ?? "");
  if (!isSpeechLang(lang) || !OPERATOR_LANGS[lang]) return problem(400, "unknown_language");

  let lines: { role: string; text: string; at?: number }[];
  try {
    const parsed: unknown = JSON.parse(String(form.get("said") ?? "[]"));
    if (!Array.isArray(parsed)) throw new Error("not a list");
    lines = parsed.slice(0, MOST_LINES).map((line) => ({
      role: (line as { role?: unknown })?.role === "you" ? "you" : "operator",
      text: String((line as { text?: unknown })?.text ?? "").slice(0, 400),
      at: Number((line as { at?: unknown })?.at) || undefined,
    }));
  } catch {
    return problem(400, "bad_request");
  }
  const talk = splitTalk(lines);
  if (talk.said === "") return problem(422, "nothing_heard");

  const rules = operatorRules();
  const seconds = Math.min(Math.max(Number(form.get("seconds")) || 1, 1), rules.talkMinutes * 60 + 15);
  const ref = String(form.get("ref") ?? "").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 64);
  if (ref === "") return problem(400, "bad_request");
  const line = await openLineFor(who);
  try {
    // A scripted talk in mock mode has no ledger entry; a real one must have been started here today.
    const known = mode === "mock" ? ref.startsWith("mock-") : await wasStarted(defaultMeter(), line, ref);
    if (!known) return problem(403, "unknown_talk");
  } catch (error) {
    console.error("The talk could not be looked up:", error);
    return problem(503, "failed");
  }

  const audio = form.get("audio");
  const clip = audio instanceof File && audio.size > 0 && audio.size <= MAX_BYTES ? audio : null;
  const store = getStore();
  if ((await store.wordsSince(line, new Date(Date.now() - WINDOW_MS))) >= WORDS_PER_WINDOW) return problem(429, "slow_down");

  try {
    const now = new Date();
    const record = await readSaid({
      id: `w-${from.id}-t${ref.toLowerCase().slice(-28)}`,
      transcript: talk.said.slice(0, MOST_CHARS),
      spoken: lang,
      from,
      to: family.you,
      now,
      earlier: await earlierFor(store, line, family.base, from.id, now),
      durationSec: seconds,
      audioType: clip ? baseType(clip.type || "audio/webm") : undefined,
      talk: talk.talk,
    });
    await store.addWord(line, record, clip ? new Uint8Array(await clip.arrayBuffer()) : undefined);
    await store.addNeeds(line, needsOf(record)).catch((error) => console.error("Her needs could not be kept:", error));
    return Response.json({ id: record.id });
  } catch (error) {
    if (error instanceof NothingHeardError) return problem(422, "nothing_heard");
    if (error instanceof BudgetError) return problem(402, "budget");
    if (error instanceof ExtractionError) return problem(502, "unreadable");
    console.error("The talk could not be made into a card:", error);
    return problem(502, "failed");
  }
}
