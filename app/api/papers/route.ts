/**
 * Show a paper.
 *
 *   POST  a photo of one page (multipart: image, from, lang). It is kept
 *         privately for her family, handed to Sarvam Document AI to be
 *         read, and the id of the paper comes straight back. Her page then
 *         asks /api/papers/[id] every second or two until it has been read.
 */
import { openLineFor, sameOrigin, whoIs } from "@/lib/auth/session";
import { may } from "@/lib/auth/who";
import { familyFor } from "@/lib/family/resolve";
import { isSpeechLang, speechCode } from "@/lib/i18n";
import { paperNote, papersToday } from "@/lib/paper/budget";
import { PAPER_RULES } from "@/lib/rules/paper";
import { isMock } from "@/lib/sarvam/config";
import { startParse } from "@/lib/sarvam/docai";
import { BudgetError } from "@/lib/sarvam/ledger";
import { defaultMeter } from "@/lib/sarvam/meter";
import { getStore } from "@/lib/store";

const problem = (status: number, error: string) => Response.json({ error }, { status });
const KINDS = new Set(["image/jpeg", "image/png"]);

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
  const family = await familyFor(who);
  const fromId = who.kind === "member" ? who.member.id : String(form.get("from") ?? "");
  const from = family.elders.find((member) => member.id === fromId);
  if (!from) return problem(400, "unknown_elder");
  const lang = String(form.get("lang") ?? "");
  if (!isSpeechLang(lang)) return problem(400, "unknown_language");
  const image = form.get("image");
  if (!(image instanceof File) || image.size === 0) return problem(400, "no_image");
  if (!KINDS.has(image.type)) return problem(415, "not_a_photo");
  if (image.size > PAPER_RULES.maxBytes) return problem(413, "too_large");

  const line = await openLineFor(who);
  try {
    if (!isMock() && (await papersToday(defaultMeter(), line)) >= PAPER_RULES.perLinePerDay) return problem(429, "enough_today");
    const bytes = new Uint8Array(await image.arrayBuffer());
    const job = await startParse({
      bytes,
      type: image.type,
      name: image.name === "sample-notice.jpg" ? image.name : image.type === "image/png" ? "paper.png" : "paper.jpg",
      // The language of her page is the best guess at the paper's; Document AI reads the English on it as well.
      language: speechCode(lang),
      note: paperNote(line),
    });
    const id = `w-${from.id}-p-${job.replace(/[^A-Za-z0-9-]/g, "")}`;
    await getStore().addPaperPhoto(line, id, bytes, image.type);
    return Response.json({ id, kind: image.type });
  } catch (error) {
    if (error instanceof BudgetError) return problem(402, "budget");
    console.error("The paper could not be sent to be read:", error);
    return problem(502, "failed");
  }
}
