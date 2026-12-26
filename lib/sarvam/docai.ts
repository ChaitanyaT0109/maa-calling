/**
 * Sarvam Document AI (Sarvam Vision): reads a photo of a paper. It is a job:
 * the page is handed over, the job is asked about every few seconds, and
 * the text comes back as blocks in reading order.
 *
 * One page is charged when the job is started, under the same ledger as
 * every other Sarvam call.
 */
import { isMock } from "./config";
import { metered, sarvam } from "./client";
import { PRICES } from "./prices";

export const DOC_MODEL = "sarvam-vision-v1";

export type ParseState = "reading" | "done" | "failed";

/** Mock mode reads every paper as this one, so the whole path runs for free. */
export const MOCK_PAPER_TEXT = [
  "COASTAL POWER DISTRIBUTION",
  "ELECTRICITY BILL (sample, not a real bill)",
  "Consumer name T. Lakshmi",
  "Service number 1100 2233 4471",
  "Units used 142",
  "Amount payable Rs. 840.00",
  "Due date 05-01-2027",
].join("\n");

export const MOCK_NOTICE_TEXT = [
  "FINAL DISCONNECTION NOTICE",
  "Your electricity connection will be DISCONNECTED TONIGHT at 9:30 PM.",
  "Pay Rs. 4,999 immediately.",
  "Call our officer on 98765 43210 and share the OTP sent to your mobile.",
].join("\n");

/** Hands one page over and returns the job's id. `language` is the paper's main language, as a code like "te-IN". */
export async function startParse(input: {
  bytes: Uint8Array;
  type: string;
  name: string;
  language?: string;
  note?: string;
}): Promise<string> {
  // Mock mode reads nothing. It tells the two sample papers apart by name, so both paths can be seen for free.
  if (isMock()) return `mock-${input.name.includes("notice") ? "notice" : "bill"}-${Date.now().toString(36)}`;
  return metered<string>(
    { product: "doc_ai", model: DOC_MODEL, estimate: PRICES.docAi.parsePerPage, note: input.note },
    async () => {
      const job = await sarvam().docAi.parse({
        file: [new File([new Uint8Array(input.bytes)], input.name, { type: input.type })],
        ...(input.language ? { language: input.language } : {}),
        output_format: "md",
        // A paper from home is often a printed form filled in by hand.
        content_type: "mixed",
      });
      return { result: job.job_id, units: 1, unit: "pages", credits: PRICES.docAi.parsePerPage };
    },
  );
}

export async function parseState(jobId: string): Promise<ParseState> {
  if (isMock()) return "done";
  const status = String((await sarvam().docAi.getStatus(jobId)).status);
  if (status === "completed" || status === "partially_completed") return "done";
  return status === "failed" || status === "rejected" ? "failed" : "reading";
}

/** The page's text, block by block in reading order, with table markup taken out. */
export async function parsedText(jobId: string): Promise<string> {
  if (isMock()) return jobId.includes("notice") ? MOCK_NOTICE_TEXT : MOCK_PAPER_TEXT;
  const results = (await sarvam().docAi.getResults(jobId)) as unknown as {
    documents?: { pages?: { blocks?: { text?: string; reading_order?: number }[] }[] }[];
  };
  const blocks = (results.documents ?? []).flatMap((document) => (document.pages ?? []).flatMap((page) => page.blocks ?? []));
  return blocks
    .slice()
    .sort((a, b) => (a.reading_order ?? 0) - (b.reading_order ?? 0))
    .map((block) => plainText(String(block.text ?? "")))
    .filter((text) => text !== "")
    .join("\n");
}

/** Tables come back as HTML. Cells are kept, a row to a line. */
export function plainText(text: string): string {
  return text
    .replace(/<\/t[dh]>\s*<t[dh][^>]*>/gi, " | ")
    .replace(/<\/tr>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n+/g, "\n")
    .trim();
}
