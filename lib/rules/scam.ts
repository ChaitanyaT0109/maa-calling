/**
 * The scam shield.
 *
 * Word sent to an elder is read aloud to her by a voice she trusts. Phone
 * scams aimed at elders work exactly that way: a trusted voice asks for a
 * code or for money. So nothing that asks for either is ever read to her,
 * whoever in the family wrote it, or whoever is holding their phone. It is
 * held back, nothing is translated or spoken, and the sender is told why.
 *
 * Three things decide, in this order.
 *
 * 1. Rules. A code, a PIN, a password or an account number is never read
 *    out, whatever the sentence around it says, and neither is a plain
 *    "send me money". No model is asked, so no wording can talk its way past.
 * 2. Sarvam Prism, for what a list of words cannot settle. "I have sent you
 *    money for the medicines" is kind and "lend me some until Friday" is
 *    not, and "read me the six numbers in the message" names no code at
 *    all. Prism answers with a probability and the thresholds below act on it.
 * 3. If Prism cannot be asked, word that talks about money is held. With
 *    her, the safe mistake is the one to make.
 */
import { operatorPolicyViolation } from "./safety";

/** What a held word asked her for. The screen has a sentence for each. */
export type HeldFor = "otp" | "pin" | "password" | "card" | "bank" | "id" | "money" | "secret";

const KIND: Record<string, HeldFor> = {
  OTP: "otp",
  PIN: "pin",
  "card CVV": "card",
  password: "password",
  "bank account number": "bank",
  "card number": "card",
  "Aadhaar number": "id",
  money: "money",
};

/** Words that mean money is being talked about, in the languages the family writes in. */
const MONEY_TALK =
  /\b(money|rupees?|rs\.?|inr|cash|loan|lend|borrow|upi|gpay|google pay|phonepe|paytm|bank|transfer|deposit)\b|₹|पैसे|पैसा|रुपये|रुपए|रुपया|उधार|बैंक|డబ్బు|రూపాయ|అప్పు|బ్యాంక్|பணம்|ரூபாய்|கடன்|வங்கி|ಹಣ|ದುಡ್ಡು|ರೂಪಾಯಿ|ಸಾಲ|ಬ್ಯಾಂಕ್/i;

/** Probabilities at which word is held. */
export const HOLD_AT = {
  /** Money is talked about, and Prism thinks she is being asked for it. */
  moneyNamed: 0.5,
  /** No money word the rules know, but Prism is sure: another language, or a way round the words. */
  moneyUnnamed: 0.8,
  /** She is being asked to read out a code or details, in words the rules do not know. */
  secret: 0.8,
} as const;

/** What Prism made of the word: each is a probability from 0 to 1. */
export interface Weighed {
  /** That the writer wants her to tell or share a code, a PIN, a password, or bank, card or ID details. */
  secret: number;
  /** That the writer wants her to send, give, lend or pay money. */
  money: number;
}

export type Screening = { held: false } | { held: true; why: HeldFor; by: "rule" | "prism" | "caution" };

export function mentionsMoney(text: string): boolean {
  return MONEY_TALK.test(text);
}

/** What the rules alone say. Free, so it runs before anything is paid for. */
export function heldByRule(text: string): HeldFor | undefined {
  const asked = operatorPolicyViolation(text);
  return asked ? (KIND[asked] ?? "secret") : undefined;
}

/**
 * Decides whether word may be read to her. `weighed` is Prism's answer, or
 * null when Prism could not be asked.
 */
export function screenWordHome(text: string, weighed: Weighed | null): Screening {
  const rule = heldByRule(text);
  if (rule) return { held: true, why: rule, by: "rule" };
  const money = mentionsMoney(text);
  if (!weighed) return money ? { held: true, why: "money", by: "caution" } : { held: false };
  if (weighed.secret >= HOLD_AT.secret) return { held: true, why: "secret", by: "prism" };
  if (weighed.money >= (money ? HOLD_AT.moneyNamed : HOLD_AT.moneyUnnamed)) {
    return { held: true, why: "money", by: "prism" };
  }
  return { held: false };
}
