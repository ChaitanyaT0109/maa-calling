/**
 * A paper being read.
 *
 *   GET  ?from=amma&lang=te&kind=image/jpeg  for her page, every second or
 *        two after she has shown a paper. While Document AI is reading it
 *        answers "reading". When the page is read, this is where it is
 *        explained, weighed and spoken, once, and kept; after that the same
 *        answer comes straight from what was kept.
 *
 * The id carries the job's id, and a job is looked at only if the photo for
 * that id is on the asker's own line. Nobody can ask about another's paper.
 */
import { openLineFor, whoIs } from "@/lib/auth/session";
import { may } from "@/lib/auth/who";
import { familyFor } from "@/lib/family/resolve";
import { isSpeechLang, scriptTag } from "@/lib/i18n";
import { readPaper, UnreadablePaperError } from "@/lib/pipeline/paper";
import type { WordRecord } from "@/lib/pipeline/wordCard";
import { parseState, parsedText } from "@/lib/sarvam/docai";
import { BudgetError } from "@/lib/sarvam/ledger";
import { getStore } from "@/lib/store";
import { needsOf } from "@/lib/store/shared";

const answer = (body: object, status = 200) => Response.json(body, { status, headers: { "cache-control": "no-store" } });

/** What her page needs once a paper has been read. Nothing of the paper's own text. */
const done = (record: WordRecord) =>
  answer({
    state: "done",
    told: record.paper?.told ?? record.original,
    tag: scriptTag(record.paper?.told ?? record.original),
    warn: Boolean(record.paper?.warn),
    hasVoice: Boolean(record.audioType),
  });

export async function GET(request: Request, context: RouteContext<"/api/papers/[id]">) {
  const { id } = await context.params;
  const asked = new URL(request.url).searchParams;
  const who = await whoIs();
  if (!may(who, "leave-word")) return answer({ error: "not_allowed" }, 403);
  const family = await familyFor(who);
  const fromId = who.kind === "member" ? who.member.id : (asked.get("from") ?? "");
  const from = family.elders.find((member) => member.id === fromId);
  const lang = asked.get("lang") ?? "";
  const kind = asked.get("kind") === "image/png" ? "image/png" : "image/jpeg";
  const prefix = `w-${fromId}-p-`;
  if (!from || !isSpeechLang(lang) || !id.startsWith(prefix) || !/^[A-Za-z0-9-]+$/.test(id)) return answer({ error: "unknown" }, 404);

  const store = getStore();
  const line = await openLineFor(who);
  try {
    const kept = await store.findWord(line, id);
    if (kept) return done(kept);
    if (!(await store.paperPhoto(line, id, kind))) return answer({ error: "unknown" }, 404);

    const job = id.slice(prefix.length);
    const state = await parseState(job);
    if (state === "reading") return answer({ state: "reading" });
    if (state === "failed") return answer({ state: "unreadable" });

    const { record, voice } = await readPaper({
      id,
      text: await parsedText(job),
      from,
      to: family.you,
      spoken: lang,
      imageType: kind,
    });
    await store.addWord(line, record, voice);
    await store.addNeeds(line, needsOf(record)).catch((error) => console.error("The paper's errand could not be kept:", error));
    return done(record);
  } catch (error) {
    if (error instanceof UnreadablePaperError) return answer({ state: "unreadable" });
    if (error instanceof BudgetError) return answer({ state: "failed", error: "budget" }, 402);
    console.error("The paper could not be explained:", error);
    return answer({ state: "failed" }, 502);
  }
}
