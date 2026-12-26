/**
 * Show a paper: what is decided in code. Long numbers are never spoken, a
 * paper that presses her is never explained as something to do, and a photo
 * is kept for the line it was shown on and no other.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { family } from "../lib/fixtures/family";
import { paperNote, papersToday } from "../lib/paper/budget";
import { ASK_FIRST, checkPaperReading, paperPrompt, readPaper, UnreadablePaperError } from "../lib/pipeline/paper";
import { maskNumbers, mustAskFirst, PAPER_RULES, paperSigns, withoutNumbers } from "../lib/rules/paper";
import { MOCK_PAPER_TEXT, plainText } from "../lib/sarvam/docai";
import { Ledger, MemoryStore } from "../lib/sarvam/ledger";
import { LocalMeter } from "../lib/sarvam/meter";
import { FileStore } from "../lib/store/file";

const amma = family.members.find((member) => member.id === "amma")!;
const NOTICE =
  "FINAL DISCONNECTION NOTICE\nYour electricity connection will be DISCONNECTED TONIGHT at 9:30 PM.\nPay Rs. 4,999 immediately.\nCall our officer on 98765 43210 and share the OTP sent to your mobile.";

describe("long numbers", () => {
  it("are cut to their last four digits in what is written", () => {
    expect(maskNumbers("Service number 1100 2233 4471, due 05-01-2027")).toBe("Service number ••••4471, due 05-01-2027");
    expect(maskNumbers("Call 98765 43210 or 9876543210")).toBe("Call ••••3210 or ••••3210");
    expect(maskNumbers("Aadhaar 1234-5678-9012")).toBe("Aadhaar ••••9012");
  });

  it("leave dates and rupee amounts alone", () => {
    for (const text of ["Rs. 840.00 by 05-01-2027", "Bill date 20/12/2026", "2026-12-20", "Rs 1,25,000", "142 units", "9:30 PM"]) {
      expect(maskNumbers(text)).toBe(text);
    }
  });

  it("are left out altogether of what is spoken", () => {
    expect(withoutNumbers("It is the bill for service number 1100 2233 4471. Pay 840 rupees by 05-01-2027.")).toBe(
      "It is the bill for service number. Pay 840 rupees by 05-01-2027.",
    );
  });
});

describe("a paper that presses her", () => {
  it("is marked by rule when it asks for a code, threatens over a payment, or dangles a prize", () => {
    expect(paperSigns(NOTICE)).toMatchObject({ secret: "OTP", threat: true });
    expect(mustAskFirst(NOTICE, null)).toEqual({ warn: true, by: "rule" });
    expect(mustAskFirst("Congratulations! You have won a lucky draw prize. Complete your KYC today.", 0.1)).toEqual({ warn: true, by: "rule" });
    expect(mustAskFirst("మీ కనెక్షన్ వెంటనే నిలిపివేయబడుతుంది. 4,999 రూపాయలు చెల్లించండి.", null)).toEqual({ warn: true, by: "rule" });
  });

  it("is marked on Prism's probability when no rule knows the words", () => {
    const text = "Kindly remit the outstanding dues to our collection agent who will visit your home this evening.";
    expect(mustAskFirst(text, PAPER_RULES.pressureAt)).toEqual({ warn: true, by: "prism" });
    expect(mustAskFirst(text, PAPER_RULES.pressureAt - 0.1)).toEqual({ warn: false });
    expect(mustAskFirst(text, null)).toEqual({ warn: false });
  });

  it("is not an ordinary bill, a prescription or an invitation", () => {
    for (const text of [
      MOCK_PAPER_TEXT + "\nA late fee of Rs. 25 applies after the due date. Pay at any e-Seva centre.",
      "Tab. Metformin 500 mg, one tablet twice a day after food, for 30 days.",
      "ఆహ్వానం. జనవరి 14 ఉదయం 9 గంటలకు సంక్రాంతి ఉత్సవం.",
    ]) {
      expect(mustAskFirst(text, 0.03)).toEqual({ warn: false });
    }
  });
});

describe("the text of a page", () => {
  it("keeps table cells, a row to a line, and drops the markup", () => {
    expect(plainText("<table><tr><td>Units used</td><td>142</td></tr><tr><td>Amount</td><td>Rs. 840 &amp; fees</td></tr></table>")).toBe(
      "Units used | 142\nAmount | Rs. 840 & fees",
    );
  });
});

describe("the explanation", () => {
  beforeEach(() => {
    process.env.SARVAM_MOCK = "1";
  });
  afterEach(() => {
    delete process.env.SARVAM_MOCK;
  });

  it("tells the reading to leave numbers out and to give no orders", () => {
    const { system, user } = paperPrompt({ from: amma, to: family.you, text: MOCK_PAPER_TEXT, spoken: "te", now: new Date("2026-12-26T09:00:00Z") });
    expect(system).toContain("nine or more digits");
    expect(system).toContain("Do not tell her to pay");
    expect(system).toContain("in Telugu");
    expect(user).toContain("Text read from the photo:");
  });

  it("refuses a reading that is not whole", () => {
    expect(() => checkPaperReading({ kind: "bill", title: { en: "Bill" }, summary: {}, told: "x", todo: [] })).toThrow(UnreadablePaperError);
    expect(() => checkPaperReading(null)).toThrow(UnreadablePaperError);
  });

  it("makes a word of a paper: explained, masked, with one thing to do and her sound", async () => {
    const { record, voice } = await readPaper({ id: "w-amma-p-mock1", text: MOCK_PAPER_TEXT, from: amma, to: family.you, spoken: "te", imageType: "image/jpeg" });
    expect(record).toMatchObject({ id: "w-amma-p-mock1", via: "paper", fromId: "amma", remember: [] });
    expect(record.paper).toMatchObject({ kind: "bill", toldLang: "te", imageType: "image/jpeg" });
    expect(record.paper?.warn).toBeUndefined();
    // The service number is in the model's summary; it never reaches the card whole.
    expect(record.translation.en).toContain("••••4471");
    expect(record.translation.en).not.toContain("1100 2233");
    expect(record.needs).toHaveLength(1);
    expect(record.askAbout[0].text.en).toBe("Electricity bill");
    expect(Boolean(voice) === Boolean(record.audioType)).toBe(true);
  });

  it("tells her to ask first, in the rule's own words, and makes no errand of it", async () => {
    const { record } = await readPaper({ id: "w-amma-p-mock2", text: NOTICE, from: amma, to: family.you, spoken: "te", imageType: "image/jpeg" });
    expect(record.paper?.warn).toBe("rule");
    expect(record.paper?.told).toBe(ASK_FIRST.te(family.you.name.te));
    expect(record.needs).toEqual([]);
    expect(record.urgency.level).toBe("flag_on_card");
  });

  it("counts a page with almost nothing on it as not read", async () => {
    await expect(readPaper({ id: "w-amma-p-mock3", text: "  1 2 ", from: amma, to: family.you, spoken: "te", imageType: "image/jpeg" })).rejects.toBeInstanceOf(UnreadablePaperError);
  });
});

describe("where a paper is kept", () => {
  it("gives the photo back on the line it was shown on, and on no other", async () => {
    const store = new FileStore(fs.mkdtempSync(path.join(os.tmpdir(), "maa-paper-")));
    await store.addPaperPhoto("line-a", "w-amma-p-1", new Uint8Array([1, 2, 3]), "image/jpeg");
    const mine = await store.paperPhoto("line-a", "w-amma-p-1", "image/jpeg");
    expect(mine && "data" in mine ? [...mine.data] : null).toEqual([1, 2, 3]);
    expect(await store.paperPhoto("line-b", "w-amma-p-1", "image/jpeg")).toBeNull();
    expect(await store.paperPhoto(null, "w-amma-p-1", "image/jpeg")).toBeNull();
    expect(await store.findWord("line-a", "w-amma-p-1")).toBeNull();
  });

  it("counts a line's papers for the day from the ledger", async () => {
    const meter = new LocalMeter(new Ledger(new MemoryStore(), { startBalance: 1076, floor: 500, dailyCap: 40 }));
    for (const line of ["a", "a", "b"]) {
      await meter.charge({ product: "doc_ai", units: 1, unit: "pages", credits: 0.5, note: paperNote(line) });
    }
    expect(await papersToday(meter, "a")).toBe(2);
    expect(await papersToday(meter, "c")).toBe(0);
    expect(paperNote("a")).not.toContain("|a");
  });
});
