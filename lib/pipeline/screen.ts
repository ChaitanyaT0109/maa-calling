/**
 * How the scam shield asks Sarvam Prism. Two questions about one piece of
 * text, each answered with a probability; nothing is generated. The rules
 * that act on the answers are in lib/rules/scam.ts.
 */
import { heldByRule, screenWordHome, type Screening, type Weighed } from "../rules/scam";
import { decide } from "../sarvam/decisions";

const MOST_CHARS = 600;

export async function weighWordHome(text: string): Promise<Weighed> {
  const answers = await decide(
    `A message written by a family member. It will be read aloud to an elderly parent or grandparent:\n"${text.slice(0, MOST_CHARS)}"`,
    {
      secret: {
        type: "noul",
        instructions:
          "Is the writer asking the elderly reader to tell, read out, share or send a code, an OTP, a PIN, a password, or bank account, card or ID numbers? Answer no if the writer is only warning the reader never to share such things.",
      },
      money: {
        type: "noul",
        instructions:
          "Is the writer asking the elderly reader to send, give, lend, pay or transfer money? Answer no if the writer is only saying that they themselves have sent or will send money, or is talking about prices or bills without asking for money.",
      },
    },
    "scam shield",
  );
  return {
    secret: answers.secret.type === "noul" ? answers.secret.noul : 1,
    money: answers.money.type === "noul" ? answers.money.noul : 1,
  };
}

/** The whole check for one piece of word home. Prism is not asked when a rule has already held it. */
export async function screen(text: string): Promise<Screening> {
  if (heldByRule(text)) return screenWordHome(text, null);
  let weighed: Weighed | null = null;
  try {
    weighed = await weighWordHome(text);
  } catch (error) {
    console.error("The scam shield could not ask Prism:", error);
  }
  return screenWordHome(text, weighed);
}
