/**
 * A name typed in English letters, written in her script, while it is being
 * typed on the set-up page ("Amma" becomes "అమ్మ").
 *
 *   POST  { name, lang }  ->  { native }
 *
 * Only for someone setting a family up or managing one, and not often: each
 * answer costs a little, so a browser gets a small allowance.
 */
import { sameOrigin, whoIs } from "@/lib/auth/session";
import { may } from "@/lib/auth/who";
import { isSpeechLang, speechCode } from "@/lib/i18n";
import { BudgetError } from "@/lib/sarvam/ledger";
import { inScript } from "@/lib/sarvam/translate";

const ALLOWANCE = 40;
const WINDOW_MS = 10 * 60 * 1000;
const asked = new Map<string, number[]>();

export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: "not_allowed" }, { status: 403 });
  const who = await whoIs();
  if (!may(who, "start-family") && !may(who, "manage")) {
    return Response.json({ error: "not_allowed" }, { status: 403 });
  }
  if (who.kind === "visitor") return Response.json({ error: "not_allowed" }, { status: 403 });

  let body: { name?: unknown; lang?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "bad_request" }, { status: 400 });
  }
  const name = String(body.name ?? "").replace(/[^\p{L}\p{M} .'-]/gu, "").trim().slice(0, 40);
  const lang = String(body.lang ?? "");
  if (name === "" || !isSpeechLang(lang)) return Response.json({ error: "bad_input" }, { status: 400 });
  if (lang === "en") return Response.json({ native: name });

  const now = Date.now();
  const recent = (asked.get(who.sessionHash) ?? []).filter((at) => now - at < WINDOW_MS);
  if (recent.length >= ALLOWANCE) return Response.json({ error: "slow_down" }, { status: 429 });
  asked.set(who.sessionHash, [...recent, now]);

  try {
    return Response.json({ native: await inScript({ name, to: speechCode(lang), note: "name in her script" }) });
  } catch (error) {
    if (error instanceof BudgetError) return Response.json({ error: "budget" }, { status: 402 });
    console.error("Could not write the name in her script:", error);
    return Response.json({ error: "failed" }, { status: 502 });
  }
}
