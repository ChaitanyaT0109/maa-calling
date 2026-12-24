/**
 * Turns a probability into an action.
 *
 * Sarvam Prism says how likely it is that a message needs the family now.
 * These thresholds, not the model, decide what happens, and the call card
 * shows the probability so the family can see why.
 */
import { findEmergency } from "./safety";

export type UrgencyLevel = "alert_now" | "flag_on_card" | "normal";

export interface UrgencyDecision {
  level: UrgencyLevel;
  /** Probability from Prism, 0 to 1. Undefined when only the keyword rule fired. */
  probability?: number;
  reason: "emergency_word" | "high_probability" | "medium_probability" | "low_probability";
  /** The emergency word that was heard, if any. */
  matched?: string;
}

export const URGENCY_THRESHOLDS = {
  alertNow: 0.7,
  flagOnCard: 0.4,
} as const;

export function decideUrgency(input: {
  /** What the elder said, in any language. */
  text: string;
  /** Prism's probability that the family should act right away. */
  urgentProbability?: number;
}): UrgencyDecision {
  const matched = findEmergency(input.text);
  if (matched) {
    return {
      level: "alert_now",
      probability: input.urgentProbability,
      reason: "emergency_word",
      matched,
    };
  }

  const p = input.urgentProbability;
  if (p === undefined || Number.isNaN(p)) {
    // No probability means the check did not run. Show it, never hide it.
    return { level: "flag_on_card", reason: "medium_probability" };
  }
  if (p >= URGENCY_THRESHOLDS.alertNow) {
    return { level: "alert_now", probability: p, reason: "high_probability" };
  }
  if (p >= URGENCY_THRESHOLDS.flagOnCard) {
    return { level: "flag_on_card", probability: p, reason: "medium_probability" };
  }
  return { level: "normal", probability: p, reason: "low_probability" };
}
