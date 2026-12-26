/**
 * A promise to call.
 *
 *   POST  whom, and when. Rules in code decide whether the time is one that
 *         can be promised. A slip is written, and she is told in her language
 *         by the same path a reply takes: it waits on her screen with Listen.
 */
import { openLineFor, whoIs } from "@/lib/auth/session";
import { may } from "@/lib/auth/who";
import { familyFor } from "@/lib/family/resolve";
import { isUiLang, speechCode, speechLangFor, type UiLang } from "@/lib/i18n";
import { madeByRule, promiseSentence } from "@/lib/pipeline/promiseWord";
import { readAloud } from "@/lib/pipeline/readAloud";
import { decideCallTime, proposalFor, type CallProposal } from "@/lib/rules/callTime";
import { slipNo } from "@/lib/rules/slips";
import { BudgetError } from "@/lib/sarvam/ledger";
import { translate } from "@/lib/sarvam/translate";
import { getStore } from "@/lib/store";

export async function POST(request: Request) {
  let body: { toId?: unknown; at?: unknown; dayOffset?: unknown; hour?: unknown; minute?: unknown; wordId?: unknown; lang?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "bad_request" }, { status: 400 });
  }

  const who = await whoIs();
  if (!may(who, "act-as-family")) return Response.json({ error: "not_allowed" }, { status: 403 });
  const family = await familyFor(who);
  const to = family.elders.find((member) => member.id === String(body.toId ?? ""));
  if (!to) return Response.json({ error: "unknown_member" }, { status: 400 });

  // A time comes either as a moment (the one she asked for) or as a day and a clock time. Both meet the same rules.
  const now = new Date();
  let proposal: CallProposal;
  if (typeof body.at === "string") {
    const at = new Date(body.at);
    if (Number.isNaN(at.getTime())) return Response.json({ error: "bad_time", reason: "invalid" }, { status: 400 });
    proposal = proposalFor(at, now);
  } else {
    proposal = { dayOffset: Number(body.dayOffset), hour: Number(body.hour), minute: Number(body.minute) };
  }
  const decision = decideCallTime(proposal, now);
  if (!decision.ok) return Response.json({ error: "bad_time", reason: decision.reason }, { status: 400 });

  const by = who.kind === "member" ? who.member.id : family.you.id;
  const reads: UiLang = typeof body.lang === "string" && isUiLang(body.lang) ? body.lang : "en";
  const into = speechLangFor(to.lang);
  // The promise as its maker reads it, and as she will hear it.
  const text = promiseSentence(reads, decision.readback, family.you.gender);

  try {
    const line = await openLineFor(who);
    const store = getStore();

    // Telling her is worth trying, but the promise stands even if it cannot be said just now.
    let replyId: string | undefined;
    let said: string | undefined;
    let told = false;
    try {
      said = madeByRule(into)
        ? promiseSentence(into, decision.readback, family.you.gender)
        : await translate({
            text: promiseSentence("en", decision.readback),
            to: speechCode(into),
            mode: "classic-colloquial",
            writer: family.you.gender,
            note: `promise to ${to.id}`,
          });
      let voice: Uint8Array | undefined;
      try {
        voice = await readAloud(said, into, `promise to ${to.id}, read aloud`);
      } catch (error) {
        console.error("A promise could not be read aloud yet:", error);
      }
      const reply = await store.addReply(line, { toId: to.id, text, spoken: said, fromId: by }, voice);
      replyId = reply.id;
      told = true;
    } catch (error) {
      if (error instanceof BudgetError) console.error("A promise was kept but could not be told:", error.message);
      else console.error("A promise was kept but could not be told:", error);
    }

    const promise = await store.addPromise(line, {
      byId: by,
      toId: to.id,
      at: decision.at,
      said,
      wordId: typeof body.wordId === "string" ? body.wordId.slice(0, 80) : undefined,
      replyId,
      now,
    });
    return Response.json({
      slip: { id: promise.id, no: slipNo(promise.id, promise.at), toId: promise.toId, at: promise.at },
      told,
    });
  } catch (error) {
    console.error("Promise failed:", error);
    return Response.json({ error: "failed" }, { status: 502 });
  }
}
