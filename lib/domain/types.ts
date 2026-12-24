/**
 * The words the whole app is built from.
 * Screens read these shapes; today they come from fixtures, later from the
 * call pipeline, with no change to the screens.
 */
import type { Lang } from "../sarvam/config";
import type { UrgencyLevel } from "../rules/urgency";

export type Tone = "marigold" | "kumkum" | "leaf" | "ink";

export interface Member {
  id: string;
  /** What the family calls them: Amma, Nanna, Ammamma. */
  name: string;
  /** The same in their own script. */
  nativeName: string;
  /** One or two letters for the avatar, in their own script. */
  initial: string;
  relation: string;
  role: "elder" | "family";
  lang: Lang;
  place: string;
  tone: Tone;
}

/** A message an elder left with the operator. */
export interface Word {
  id: string;
  fromId: string;
  toId: string;
  /** Already formatted for display, for example "Today, 9:40 AM". */
  receivedLabel: string;
  /** Postmark text: place and date. */
  postmark: { place: string; date: string };
  durationSec: number;
  /** What was said, in the speaker's own language. */
  original: string;
  translation: string;
  /** Things worth asking about, drawn from this message and earlier calls. */
  askAbout: { text: string; from: "this message" | "earlier call" }[];
  /** The time the elder said suits them, after the rules accepted it. */
  bestTime?: { label: string; native: string };
  urgency: { level: UrgencyLevel; probability: number };
  mood: string;
  heard: boolean;
  /** Seed for the waveform drawing, so the same clip always looks the same. */
  waveSeed: number;
}

/** How one relationship is doing, counted in real calls between people. */
export interface Bond {
  memberId: string;
  lastSpokeLabel: string;
  daysSince: number;
  callsThisMonth: number;
}

export interface BookedCall {
  id: string;
  withId: string;
  whenLabel: string;
  native: string;
  /** The if-then plan the caller set for themselves. */
  plan: string;
  status: "upcoming" | "done" | "missed";
}

export interface BulletinLine {
  /** Stage direction, shown as a small tag. */
  feeling?: string;
  text: string;
  translation: string;
}

export interface Bulletin {
  id: string;
  weekLabel: string;
  title: string;
  nativeTitle: string;
  durationSec: number;
  languages: Lang[];
  lines: BulletinLine[];
}

export interface FamilySnapshot {
  you: Member;
  members: Member[];
  words: Word[];
  bonds: Bond[];
  booked: BookedCall[];
  bulletin: Bulletin;
  week: { realCalls: number; minutesTogether: number; streakWeeks: number };
}
