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

/** Ten minutes is five talks, Rs 35 a day at most. The day's credit cap is set above that, so messages and papers keep their room. */
export const OPERATOR_RULES: OperatorRules = { minutesPerDay: 10, talkMinutes: 2, talksPerLine: 1 };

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

export interface TalkLine {
  role: "you" | "operator";
  text: string;
  /** When her page heard it, in milliseconds. Lines kept before this was noted have none. */
  at?: number;
}

/** Two lines from one side this close together, with nothing from the other side between, are one sentence being heard. */
const SAME_BREATH_MS = 5000;

const bare = (text: string) => text.replace(/[\s.,!?;:।"'`-]+/g, "");

/** Whether one line is the other said again: the same start, a little longer or a little different at the end. */
function sameLine(before: string, after: string): boolean {
  const a = bare(before);
  const b = bare(after);
  if (a === "" || b === "") return false;
  if (a.startsWith(b) || b.startsWith(a)) return true;
  let shared = 0;
  while (shared < a.length && shared < b.length && a[shared] === b[shared]) shared++;
  return shared >= 6 && shared >= Math.min(a.length, b.length) * 0.7;
}

/**
 * A talk as it was meant. Sarvam sends each side's words as they are heard,
 * so a sentence still being spoken arrives two or three times, each a
 * little longer or corrected ("Sunday evening." then "Sunday evening at 6.").
 * The first words are often misheard and then put right, so the beginning
 * cannot be trusted to match. What can be trusted is the clock: a line that
 * follows the same speaker's line within a few seconds, with nothing from
 * the other side between, is that line heard again, and takes its place.
 * Further apart, a line that starts the same way does too.
 */
export function mergeTalk(lines: { role: string; text: string; at?: number }[]): TalkLine[] {
  const kept: TalkLine[] = [];
  for (const line of lines) {
    const role = line.role === "you" ? "you" : "operator";
    const text = String(line.text ?? "").replace(/\s+/g, " ").trim();
    if (text === "") continue;
    const at = typeof line.at === "number" && Number.isFinite(line.at) ? line.at : undefined;
    const before = kept[kept.length - 1];
    if (before && before.role === role && at !== undefined && before.at !== undefined && at - before.at <= SAME_BREATH_MS) {
      kept[kept.length - 1] = { role, text, at };
      continue;
    }
    let last = -1;
    for (let at = kept.length - 1; at >= 0; at--) {
      if (kept[at].role === role) {
        last = at;
        break;
      }
    }
    if (last >= 0 && sameLine(kept[last].text, text)) {
      // A line cut off mid-word is shorter than the one before it; the whole one stays.
      if (bare(text).length >= bare(kept[last].text).length || !bare(kept[last].text).startsWith(bare(text))) {
        kept[last] = { role, text, ...(at !== undefined ? { at } : {}) };
      }
      continue;
    }
    kept.push({ role, text, ...(at !== undefined ? { at } : {}) });
  }
  return kept;
}

/**
 * What she said, out of both sides of a talk. Her lines are kept word for
 * word and joined; the operator's are kept apart, as context for the reading
 * and never as her words.
 */
export function splitTalk(lines: { role: string; text: string }[]): { said: string; asked: string[]; talk: TalkLine[] } {
  const talk = mergeTalk(lines);
  return {
    said: talk
      .filter((line) => line.role === "you")
      .map((line) => line.text)
      .join(" "),
    asked: talk.filter((line) => line.role === "operator").map((line) => line.text),
    talk,
  };
}
