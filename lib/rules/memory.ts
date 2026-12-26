/**
 * Memory: what she said in earlier messages, offered to the reading of a new
 * one, so that her card can suggest asking about it.
 *
 * No new model and no new call. Each reading already notes up to three
 * facts worth remembering; here the recent ones are picked, by rule, and
 * handed to the next reading as a short numbered list. The model may word
 * one of them as a topic. Which fact it was, whether it is recent enough,
 * and that a card carries at most one remembered topic are all checked in
 * code (lib/pipeline/wordCard.ts).
 */
export const MEMORY_RULES = {
  /** A fact older than this is no longer offered. */
  days: 30,
  /** At most this many facts go into a reading, newest first. */
  offered: 5,
} as const;

/** A fact noted from one of her earlier messages, and when she said it (ISO). */
export interface EarlierFact {
  text: string;
  at: string;
}

export interface OfferedFact extends EarlierFact {
  daysAgo: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** The facts a new reading is shown: recent, said before now, each once, newest first. */
export function factsToOffer(kept: EarlierFact[], now: Date): OfferedFact[] {
  const seen = new Set<string>();
  return kept
    .map((fact) => ({ ...fact, text: fact.text.trim(), daysAgo: Math.floor((now.getTime() - new Date(fact.at).getTime()) / DAY_MS) }))
    .filter((fact) => fact.text !== "" && Number.isFinite(fact.daysAgo))
    .filter((fact) => new Date(fact.at).getTime() < now.getTime() && fact.daysAgo <= MEMORY_RULES.days)
    .sort((a, b) => b.at.localeCompare(a.at))
    .filter((fact) => {
      const key = fact.text.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, MEMORY_RULES.offered);
}

/** Words that say nothing about what a fact is about. Days and months are here because "Friday" alone is no subject. */
const EMPTY_WORDS = new Set(
  (
    "about after again also been before being came come coming does done from gave give going gone have having " +
    "her here hers him his into just last like made make more much need next over said says some soon than that " +
    "the their them then there they this time today told took very want wants was week weeks well went were what " +
    "when will with would year your " +
    "monday tuesday wednesday thursday friday saturday sunday " +
    "january february march april june july august september october november december"
  ).split(" "),
);

/** The words that carry a sentence's subject, cut back so that "hurting" and "hurts" meet. */
function subjectWords(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter((word) => word.length >= 4 && !EMPTY_WORDS.has(word))
    .map((word) => word.replace(/(ing|ed|es|s)$/, ""));
}

/**
 * Whether a new message is about the same thing as an earlier fact. If at
 * least half of the fact's subject words are in the message's English
 * reading, it is: the newer words stand, and the fact is not brought up.
 */
export function sameSubject(fact: string, english: string): boolean {
  const wanted = [...new Set(subjectWords(fact))];
  if (wanted.length === 0) return false;
  const said = new Set(subjectWords(english));
  return wanted.filter((word) => said.has(word)).length * 2 >= wanted.length;
}

/**
 * Whether a noted fact is in her words at all: it has to share at least one
 * subject word with the English reading of what she said. A fact that
 * shares none was made up, and is not kept. Forgetting is the safe mistake.
 */
export function inHerWords(fact: string, english: string): boolean {
  const said = new Set(subjectWords(english));
  return subjectWords(fact).some((word) => said.has(word));
}

/** How long ago, as the reading is told it. */
export function agoLabel(daysAgo: number): string {
  if (daysAgo <= 0) return "earlier today";
  if (daysAgo === 1) return "yesterday";
  if (daysAgo < 12) return `${daysAgo} days ago`;
  return `about ${Math.round(daysAgo / 7)} weeks ago`;
}
