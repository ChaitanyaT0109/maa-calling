/**
 * Word sent home. What a family member wrote is put into the elder's own
 * everyday language by Mayura, and kept for the operator to read on her
 * next call.
 */
import { family } from "@/lib/fixtures/family";
import { isSpeechLang, isUiLang, sarvamCode, speechCode } from "@/lib/i18n";
import { BudgetError } from "@/lib/sarvam/ledger";
import { translate } from "@/lib/sarvam/translate";
import { getStore } from "@/lib/store";
import { openLine } from "@/lib/store/session";

const MAX_CHARS = 600;

export async function POST(request: Request) {
  let body: { toId?: unknown; text?: unknown; lang?: unknown; into?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "bad_request" }, { status: 400 });
  }
  const to = family.members.find((member) => member.id === String(body.toId ?? ""));
  const text = String(body.text ?? "").trim();
  const lang = String(body.lang ?? "en");
  // The language she last spoke, when the card knows it; otherwise her usual one.
  const into = String(body.into ?? "");
  if (into !== "" && !isSpeechLang(into)) {
    return Response.json({ error: "unknown_language" }, { status: 400 });
  }
  if (!to) return Response.json({ error: "unknown_member" }, { status: 400 });
  if (text === "" || text.length > MAX_CHARS) {
    return Response.json({ error: "bad_text" }, { status: 400 });
  }

  try {
    const line = await openLine();
    const spoken = await translate({
      text,
      // The writer may mix languages; let Mayura work out which unless we know.
      from: isUiLang(lang) && lang !== "en" ? sarvamCode(lang) : undefined,
      to: into === "" ? to.lang : speechCode(into),
      // Everyday speech, with fewer English words than the modern setting:
      // this is read aloud to a parent or grandparent.
      mode: "classic-colloquial",
      note: `reply to ${to.id}`,
    });
    const reply = await getStore().addReply(line, { toId: to.id, text, spoken });
    return Response.json({ reply });
  } catch (error) {
    if (error instanceof BudgetError) {
      return Response.json({ error: "budget", detail: error.message }, { status: 402 });
    }
    console.error("Reply failed:", error);
    return Response.json({ error: "failed" }, { status: 502 });
  }
}
