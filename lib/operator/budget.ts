/**
 * The operator's minutes, kept in the same ledger as every other Sarvam
 * charge. A talk is written down at its full length before her browser is
 * given a line, so the day's limit and the credit limits both hold even
 * though the talk itself never passes through this server.
 */
import { createHash } from "node:crypto";
import { decideTalk, minutesUsed, type CountedTalk, type OperatorRules, type TalkDecision } from "../rules/operator";
import type { Meter } from "../sarvam/meter";
import { voiceAgentCost } from "../sarvam/prices";

const NOTE = "operator talk";

/** A line is a private key to a family's words, so only a short hash of it is written in the ledger. */
export function lineMark(line: string): string {
  return createHash("sha256").update(line).digest("hex").slice(0, 16);
}

/** Today's talks, read back from the ledger. */
export async function talksToday(meter: Meter): Promise<(CountedTalk & { ref?: string })[]> {
  const entries = await meter.today("voice_agent");
  return entries
    .filter((entry) => entry.note?.startsWith(NOTE))
    .map((entry) => {
      const [, line = "", ref = ""] = (entry.note ?? "").split("|");
      return { line, minutes: Math.round(entry.units / 60), ...(ref ? { ref } : {}) };
    });
}

export async function mayTalk(meter: Meter, line: string, rules: OperatorRules): Promise<TalkDecision & { used: number }> {
  const talks = await talksToday(meter);
  return { ...decideTalk(talks, lineMark(line), rules), used: minutesUsed(talks) };
}

/** Writes one talk down at its full length. Throws if the credit limits would be passed. */
export async function countTalk(meter: Meter, line: string, ref: string, rules: OperatorRules): Promise<void> {
  const seconds = rules.talkMinutes * 60;
  await meter.charge({
    product: "voice_agent",
    model: "voice-agents",
    units: seconds,
    unit: "seconds",
    credits: voiceAgentCost(seconds),
    note: `${NOTE}|${lineMark(line)}|${ref.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 64)}`,
  });
}

/** Whether a talk with this reference was started today on this line. */
export async function wasStarted(meter: Meter, line: string, ref: string): Promise<boolean> {
  const mark = lineMark(line);
  return (await talksToday(meter)).some((talk) => talk.line === mark && talk.ref === ref);
}
