/**
 * What an elder said in earlier messages on a line, picked for the reading
 * of a new one. A word from the dial and a talk with the operator both ask
 * here. If the facts cannot be read, the word still goes through without them.
 */
import type { FamilySnapshot } from "../domain/types";
import { factsToOffer, MEMORY_RULES, type OfferedFact } from "../rules/memory";
import type { Store } from "../store/shared";

const DAY_MS = 24 * 60 * 60 * 1000;

export async function earlierFor(
  store: Store,
  line: string,
  base: FamilySnapshot,
  fromId: string,
  now: Date,
): Promise<OfferedFact[]> {
  const since = new Date(now.getTime() - MEMORY_RULES.days * DAY_MS);
  const kept = await store.rememberedBy(line, fromId, since).catch((error) => {
    console.error("Earlier facts could not be read:", error);
    return [];
  });
  // The sample family starts with a few, so a visitor's first card can remember one.
  const sample = (base.pastFacts ?? [])
    .filter((fact) => fact.fromId === fromId)
    .map((fact) => ({ text: fact.text, at: new Date(now.getTime() - fact.daysAgo * DAY_MS).toISOString() }));
  return factsToOffer([...kept, ...sample], now);
}
