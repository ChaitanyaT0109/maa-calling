/**
 * Word sent home.
 *
 *   POST  what a family member wrote. Mayura puts it into the language the
 *         elder speaks, and Bulbul reads it aloud in a voice of that
 *         language. Both are kept for her. Word that asks her for a code or
 *         for money is held back first (lib/rules/scam.ts): it is never
 *         kept, never spoken, and the sender is told why.
 *   GET   the replies an elder has not heard yet (?to=amma), for her screen.
 */
import { lineFor, openLineFor, whoIs } from "@/lib/auth/session";
import { may } from "@/lib/auth/who";
import { familyFor } from "@/lib/family/resolve";
import {
  isSpeechLang,
  isUiLang,
  sarvamCode,
  scriptTag,
  speechCode,
  speechLangFor,
} from "@/lib/i18n";
import { readAloud } from "@/lib/pipeline/readAloud";
import { screen } from "@/lib/pipeline/screen";
import { heldByRule, screenWordHome } from "@/lib/rules/scam";
import { BudgetError } from "@/lib/sarvam/ledger";
import { translate } from "@/lib/sarvam/translate";
import { getStore } from "@/lib/store";

const MAX_CHARS = 600;

export async function POST(request: Request) {
  let body: { toId?: unknown; text?: unknown; lang?: unknown; into?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "bad_request" }, { status: 400 });
  }
  const who = await whoIs();
  if (!may(who, "act-as-family")) return Response.json({ error: "not_allowed" }, { status: 403 });
  const family = await familyFor(who);
  const to = family.members.find((member) => member.id === String(body.toId ?? ""));
  const text = String(body.text ?? "").trim();
  const lang = String(body.lang ?? "en");
  // The language she last spoke, when the card knows it; otherwise her usual one.
  const asked = String(body.into ?? "");
  if (asked !== "" && !isSpeechLang(asked)) {
    return Response.json({ error: "unknown_language" }, { status: 400 });
  }
  if (!to) return Response.json({ error: "unknown_member" }, { status: 400 });
  if (text === "" || text.length > MAX_CHARS) {
    return Response.json({ error: "bad_text" }, { status: 400 });
  }
  const into = asked !== "" && isSpeechLang(asked) ? asked : speechLangFor(to.lang);

  // The rules are free, so they run before anything is paid for.
  const byRule = heldByRule(text);
  if (byRule) return Response.json({ error: "held", why: byRule, by: "rule" }, { status: 422 });

  try {
    const line = await openLineFor(who);
    // Prism weighs the word while Mayura translates it, so a kind word waits no longer than before.
    const weighing = screen(text);
    const spoken = await translate({
      text,
      // The writer may mix languages; let Mayura work out which unless we know.
      from: isUiLang(lang) && lang !== "en" ? sarvamCode(lang) : undefined,
      to: speechCode(into),
      // Everyday speech, with fewer English words than the modern setting:
      // this is read aloud to a parent or grandparent.
      mode: "classic-colloquial",
      // The one who writes replies in this family; his words keep his verb forms.
      writer: family.you.gender,
      note: `reply to ${to.id}`,
    });
    const verdict = await weighing;
    if (verdict.held) return Response.json({ error: "held", why: verdict.why, by: verdict.by }, { status: 422 });
    // Her own language is checked too: the rules know it even when they do not know the writer's.
    const inHerWords = screenWordHome(spoken, { secret: 0, money: 0 });
    if (inHerWords.held) return Response.json({ error: "held", why: inHerWords.why, by: "rule" }, { status: 422 });
    // The reply is worth keeping even if it cannot be spoken just now. It is
    // read aloud the first time she presses Listen instead.
    let voice: Uint8Array | undefined;
    try {
      voice = await readAloud(spoken, into, `reply to ${to.id}, read aloud`);
    } catch (error) {
      console.error("Reply could not be read aloud yet:", error);
    }

    // Who wrote it is kept, so a family of several can see whose word went back.
    const fromId = who.kind === "member" ? who.member.id : family.you.id;
    const reply = await getStore().addReply(line, { toId: to.id, text, spoken, fromId }, voice);
    return Response.json({ reply, hasVoice: voice !== undefined });
  } catch (error) {
    if (error instanceof BudgetError) {
      return Response.json({ error: "budget", detail: error.message }, { status: 402 });
    }
    console.error("Reply failed:", error);
    return Response.json({ error: "failed" }, { status: 502 });
  }
}

export async function GET(request: Request) {
  const who = await whoIs();
  if (!may(who, "hear-replies")) return Response.json({ error: "not_allowed" }, { status: 403 });
  const family = await familyFor(who);
  // Her own device hears only what was sent to her, whatever the address says.
  const toId = who.kind === "member" ? who.member.id : (new URL(request.url).searchParams.get("to") ?? "");
  if (!family.elders.some((member) => member.id === toId)) {
    return Response.json({ error: "unknown_elder" }, { status: 400 });
  }
  const waiting = await getStore().waitingReplies(await lineFor(who), toId);
  return Response.json({
    // Her screen needs her language's words, and nothing else about the reply.
    replies: waiting.map((reply) => ({
      id: reply.id,
      spoken: reply.spoken,
      tag: scriptTag(reply.spoken),
      hasVoice: reply.hasVoice,
    })),
  });
}
