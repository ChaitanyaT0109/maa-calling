/**
 * Show a paper: the rules.
 *
 * She photographs a bill, a prescription or a letter she cannot read. A
 * model reads it and explains it, but three things are decided here.
 *
 * 1. Long numbers are never spoken or written in the explanation. An
 *    account, card, Aadhaar or phone number read aloud in a room is a leak,
 *    so any run of nine or more digits is cut to its last four. Dates and
 *    rupee amounts are left alone. The photo itself is for her family only.
 * 2. A paper that presses her to pay or to share a code is never explained
 *    as something to do. She is told to wait and ask her family first.
 *    Rules decide; Sarvam Prism adds a probability for what a word list
 *    cannot settle.
 * 3. How many papers a line may show in a day, since each page costs money.
 */
import { operatorPolicyViolation } from "./safety";

export const PAPER_RULES = {
  /** Papers one line may show in a day. */
  perLinePerDay: 5,
  /** The largest photo taken in, after her browser has made it smaller. */
  maxBytes: 3.5 * 1024 * 1024,
  /** Fewer letters than this and the page counts as not read. */
  minChars: 12,
  /** At or above this probability from Prism, the paper is treated as pressing her. */
  pressureAt: 0.6,
} as const;

export const PAPER_KINDS = ["bill", "prescription", "letter", "notice", "invitation", "receipt", "form", "other"] as const;
export type PaperKind = (typeof PAPER_KINDS)[number];

/** Digits in a run, with single spaces or hyphens between groups: "1100 2233 4471", "98765-43210". */
const LONG_NUMBER = /\d(?:[ -]?\d){8,}/g;
/** Day, month, year in the usual orders, which are not account numbers. */
const DATE = /^(\d{1,2}[-/ ]\d{1,2}[-/ ]\d{2,4}|\d{4}[-/ ]\d{1,2}[-/ ]\d{1,2})$/;

/** Cuts every long number to its last four digits. */
export function maskNumbers(text: string): string {
  return text.replace(LONG_NUMBER, (run) => {
    if (DATE.test(run.trim())) return run;
    const digits = run.replace(/\D/g, "");
    return `••••${digits.slice(-4)}`;
  });
}

/** For words that will be spoken: a long number is left out altogether. */
export function withoutNumbers(text: string): string {
  return text
    .replace(LONG_NUMBER, (run) => (DATE.test(run.trim()) ? run : ""))
    .replace(/\s{2,}/g, " ")
    .replace(/\s+([.,;:।])/g, "$1")
    .trim();
}

const THREAT =
  /\b(disconnect\w*|blocked|suspend\w*|legal action|arrest\w*|penalt\w+|last warning|final notice|immediately|urgent\w*|within \d+ (hours?|minutes?)|tonight|expire[sd]?)\b|వెంటనే|నిలిపివేయ|బ్లాక్|तुरंत|बंद कर|ब्लॉक|உடனடியாக|ತಕ್ಷಣ/i;
const PAYMENT =
  /\b(pay|payment|deposit|transfer|fee|charges?|rs\.?|inr|rupees?)\b|₹|చెల్లించ|కట్టండి|రూపాయ|भुगतान|जमा कर|रुपये|செலுத்த|ரூபாய்|ಪಾವತಿ|ರೂಪಾಯಿ/i;
const BAIT = /\b(lottery|prize|winner|you have won|lucky draw|kyc|reward points|gift card|refund pending)\b|లాటరీ|బహుమతి|लॉटरी|इनाम|கேஒய்சி|ಲಾಟರಿ/i;

export interface PaperSigns {
  /** It asks for a code, a PIN, a password or an account number. */
  secret?: string;
  /** It threatens or hurries, and names a payment. */
  threat: boolean;
  /** It dangles a prize, or demands KYC. */
  bait: boolean;
}

export function paperSigns(text: string): PaperSigns {
  const secret = operatorPolicyViolation(text);
  return {
    ...(secret ? { secret } : {}),
    threat: THREAT.test(text) && PAYMENT.test(text),
    bait: BAIT.test(text),
  };
}

/**
 * Whether she is told to wait and ask her family first. `pressure` is
 * Prism's probability that the paper presses her to pay or share details in
 * a hurry, or null when Prism could not be asked.
 */
export function mustAskFirst(text: string, pressure: number | null): { warn: boolean; by?: "rule" | "prism" } {
  const signs = paperSigns(text);
  if (signs.secret || signs.threat || signs.bait) return { warn: true, by: "rule" };
  if (pressure !== null && pressure >= PAPER_RULES.pressureAt) return { warn: true, by: "prism" };
  return { warn: false };
}
