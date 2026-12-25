/**
 * A spoken reply, tidied.
 *
 *   POST  a short clip of a family member speaking (multipart: audio,
 *         seconds, lang). Sarvam Dictate returns what they meant to say,
 *         without the fillers, for them to check before it is sent.
 *
 * The clip is not kept. Only the text comes back.
 */
import { baseType } from "@/lib/audio/kind";
import { whoIs } from "@/lib/auth/session";
import { may } from "@/lib/auth/who";
import { familyFor } from "@/lib/family/resolve";
import { isUiLang, sarvamCode } from "@/lib/i18n";
import { DICTATE_MAX_SECONDS, dictate } from "@/lib/sarvam/dictate";
import { BudgetError } from "@/lib/sarvam/ledger";

/** Hosts cap a request at about 4.5 MB; thirty seconds of speech is far under this. */
const MAX_BYTES = 4 * 1024 * 1024;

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
  const who = await whoIs();
  if (!may(who, "act-as-family")) return problem(403, "not_allowed");
  const family = await familyFor(who);
  const audio = form.get("audio");
  if (!(audio instanceof File) || audio.size === 0) return problem(400, "no_audio");
  if (audio.size > MAX_BYTES) return problem(413, "too_large", "The clip is over 4 MB.");
  const seconds = Number(form.get("seconds"));
  if (!Number.isFinite(seconds) || seconds < 1) return problem(422, "nothing_heard");
  if (seconds > DICTATE_MAX_SECONDS) {
    return problem(413, "too_long", `Clips can be up to ${DICTATE_MAX_SECONDS} seconds.`);
  }
  const lang = String(form.get("lang") ?? "en");
  if (!isUiLang(lang)) return problem(400, "unknown_language");

  try {
    const bytes = new Uint8Array(await audio.arrayBuffer());
    const result = await dictate({
      file: new File([bytes], "reply", { type: baseType(audio.type || "audio/webm") }),
      seconds: Math.ceil(seconds),
      // Someone reading in English may still speak another language, or mix
      // two, so English lets Dictate work it out. Any other choice is trusted.
      language: lang === "en" ? undefined : sarvamCode(lang),
      // English spelling needs help with names such as Ammamma. In her own
      // script they are ordinary words, and listing them made Dictate write
      // "అమ్మా" as "Amma" in the middle of a Telugu sentence.
      names: lang === "en" ? family.members.map((member) => member.name.en) : undefined,
      note: "spoken reply",
    });
    if (result.text === "") return problem(422, "nothing_heard");
    return Response.json(result);
  } catch (error) {
    if (error instanceof BudgetError) return problem(402, "budget", error.message);
    console.error("Dictation failed:", error);
    return problem(502, "failed");
  }
}
