/**
 * The operator who talks back, and how much she may talk.
 *
 * A talk with the operator is the one costly thing a family can do here:
 * Sarvam Voice Agents is billed by the minute, where a word left on the dial
 * costs a few paise. So the dial stays the everyday way, and the operator is
 * an extra with a hard daily limit that the person who runs the site sets.
 *
 * Every talk is counted at its full length before it starts, because the
 * talk itself runs between her browser and Sarvam and this server cannot see
 * it end. Counting the whole length is the mistake that cannot overspend.
 */
export interface OperatorRules {
  /** Minutes the operator may talk in a day, across everyone. */
  minutesPerDay: number;
  /** The longest one talk can run. The same limit is set on the agent itself. */
  talkMinutes: number;
  /** Talks one line may have in a day. Stops one visitor using up the day. */
  talksPerLine: number;
}

/** Six minutes is three talks, about Rs 21 a day: enough to try her, and small beside the day's credit cap. */
export const OPERATOR_RULES: OperatorRules = { minutesPerDay: 6, talkMinutes: 2, talksPerLine: 1 };

/** One talk already counted today: whose line, and the minutes set aside for it. */
export interface CountedTalk {
  line: string;
  minutes: number;
}

export type TalkDecision =
  | { ok: true }
  /** "resting": the day's minutes are used. "had_one": this line has had its talk today. */
  | { ok: false; why: "resting" | "had_one" };

export function minutesUsed(talks: CountedTalk[]): number {
  return talks.reduce((sum, talk) => sum + talk.minutes, 0);
}

/** Whether one more talk may start on this line today. */
export function decideTalk(talks: CountedTalk[], line: string, rules: OperatorRules = OPERATOR_RULES): TalkDecision {
  if (minutesUsed(talks) + rules.talkMinutes > rules.minutesPerDay) return { ok: false, why: "resting" };
  if (talks.filter((talk) => talk.line === line).length >= rules.talksPerLine) return { ok: false, why: "had_one" };
  return { ok: true };
}

/**
 * What she said, out of both sides of a talk. Her lines are kept word for
 * word and joined; the operator's are kept apart, as context for the reading
 * and never as her words.
 */
export function splitTalk(lines: { role: string; text: string }[]): { said: string; asked: string[] } {
  const clean = lines
    .map((line) => ({ role: line.role, text: String(line.text ?? "").replace(/\s+/g, " ").trim() }))
    .filter((line) => line.text !== "");
  return {
    said: clean
      .filter((line) => line.role === "you")
      .map((line) => line.text)
      .join(" "),
    asked: clean.filter((line) => line.role === "operator").map((line) => line.text),
  };
}
