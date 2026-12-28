/**
 * The words the whole app is built from.
 * Screens read these shapes; today they come from fixtures, later from the
 * call pipeline, with no change to the screens.
 *
 * Anything a family member reads is Localized: one text per reading
 * language. What an elder actually said is kept once, in their own words.
 */
import type { Localized, SpeechLang } from "../i18n/languages";
import type { UrgencyLevel } from "../rules/urgency";
import type { PaperKind } from "../rules/paper";
import type { Lang } from "../sarvam/config";

/** Avatar colours. None is red: red is kept for the call button. */
export type Tone = "marigold" | "deep" | "leaf" | "ink";

export interface Member {
  id: string;
  /** What the family calls them (Amma, Nanna, Ammamma), in each script. */
  name: Localized;
  /** One or two letters for the avatar, in their own script. */
  initial: string;
  role: "elder" | "family";
  /** The language they speak, and the one the operator speaks to them. */
  lang: Lang;
  place: Localized;
  tone: Tone;
  /** How they are related to the one who should call, in English ("mother"). */
  kin?: string;
  /** Used only so a translation of their words takes the right verb forms. */
  gender?: "male" | "female";
  /** Their name in their own script, for people whose language the family pages are not written in. */
  nativeName?: string;
  /** Only so the Call button can ring them. Never sent to an elder's screen. */
  phone?: string;
}

/** A paper she photographed for her family: what it is, and what she was told about it. */
export interface Paper {
  kind: PaperKind;
  /** A short name for it, in each reading language. */
  title: Localized;
  /** The words read aloud to her, and the language they were in. */
  told: string;
  toldLang: SpeechLang;
  /** MIME type of the photo kept for her family. */
  imageType: string;
  /** Set when she was told to wait and ask first: by a rule, or by Prism's probability. */
  warn?: "rule" | "prism";
  /** Prism's probability that the paper presses her to pay or share details. */
  pressure?: number;
}

/** A message an elder left with the operator. */
export interface Word {
  id: string;
  fromId: string;
  toId: string;
  /** When it arrived, already worded for display. */
  received: Localized;
  /** Postmark text: place and date, as stamped. */
  postmark: { place: string; date: string };
  durationSec: number;
  /** What was said, in the speaker's own language and script. */
  original: string;
  /** The language it was spoken in. Left out, it is the speaker's usual language. */
  spokenLang?: SpeechLang;
  /** The same in each reading language. */
  translation: Localized;
  /** Things worth asking about, drawn from this message and earlier calls. */
  askAbout: { text: Localized; from: "this message" | "earlier call" }[];
  /** Set when she told this to the operator in a talk, or showed a paper, and did not leave it on the dial. */
  via?: "operator" | "paper";
  /** Set when Sarvam 105B's reading could not be used and the open-weight model on Token Factory read it. */
  readBy?: "backup";
  /** A paper she photographed, when this is one. The reading is in `translation`. */
  paper?: Paper;
  /** The time the elder said suits them, after the rules accepted it. */
  bestTime?: Localized;
  /** That same time as a moment (ISO), so a call can be promised for it with one press. */
  bestTimeAt?: string;
  urgency: { level: UrgencyLevel; probability: number };
  mood: Localized;
  heard: boolean;
  /** Seed for the waveform drawing, so the same clip always looks the same. */
  waveSeed: number;
  /** Her real voice, when the word came in through the pipeline. */
  audioUrl?: string;
  /** ISO time it arrived. Sample words have none. */
  arrivedAt?: string;
}

/** How one relationship is doing, counted in real calls between people. */
export interface Bond {
  memberId: string;
  daysSince: number;
  callsThisMonth: number;
}

export interface BookedCall {
  id: string;
  withId: string;
  when: Localized;
  /** The if-then plan the caller set for themselves. */
  plan: Localized;
  status: "upcoming" | "done" | "missed";
}

export interface BulletinLine {
  /** Stage direction, shown as a small tag. */
  feeling?: string;
  text: Localized;
}

/** One spoken line of a bulletin, as a clip the browser can play. */
export interface BulletinClip {
  src: string;
  seconds: number;
}

export interface Bulletin {
  id: string;
  week: Localized;
  title: Localized;
  durationSec: number;
  lines: BulletinLine[];
  /**
   * The bulletin read aloud: for each language, one clip per line, in order.
   * A language with no clips is shown as text and steps through in silence.
   */
  voice?: Partial<Record<keyof Localized, BulletinClip[]>>;
}

/** One real call between two people, as the Calls tab lists it. */
export interface CallEntry {
  id: string;
  withId: string;
  minutes: number;
  /** ISO time the call was marked. */
  at: string;
}

/**
 * A sample call, kept as "so many days ago, at this time", so the sample
 * family's week is always this week.
 */
export interface PastCall {
  id: string;
  withId: string;
  minutes: number;
  daysAgo: number;
  /** Clock time in India, as "20:10". */
  time: string;
}

/** Word the family sent back to an elder, and whether she has heard it. */
export interface SentReply {
  id: string;
  toId: string;
  /** Who in the family wrote it, when that was kept. */
  fromId?: string;
  text: string;
  /** The same in her language, as the operator read it to her. */
  spoken: string;
  /** ISO time it was sent. */
  at: string;
  heard: boolean;
  /** ISO time she pressed Listen, when that was kept. */
  heardAt?: string;
}

/** Something an elder said she needs: rice, a medicine, a bill to pay. */
export interface Need {
  id: string;
  /** Who needs it. */
  fromId: string;
  /** In each reading language, as a short name for the thing. */
  text: Localized;
  /** The word it was heard in, when there is one. */
  wordId?: string;
  /** ISO time it was first heard. */
  at: string;
  /** Set once someone in the family has taken care of it. */
  doneAt?: string;
  doneBy?: string;
}

/** A sample fact from an earlier message, kept as days ago so it never goes stale. */
export interface PastFact {
  fromId: string;
  text: string;
  daysAgo: number;
}

/** A sample need, kept as days ago so the sample family always has some. */
export interface PastNeed {
  id: string;
  fromId: string;
  text: Localized;
  daysAgo: number;
}

export type SlipStatus = "open" | "due" | "kept" | "missed";

/** A call someone in the family has promised an elder, as a booking slip. */
export interface Slip {
  id: string;
  /** The number printed on it. */
  no: string;
  /** Who promised, and whom. */
  byId: string;
  toId: string;
  /** ISO time of the promised call. */
  at: string;
  /** Worked out from the time and the calls counted, never set by hand. */
  status: SlipStatus;
  /** The word that told her, when that is known. */
  replyId?: string;
  /** When the promise was made (ISO), so a new slip can arrive with a little ceremony. */
  madeAt?: string;
  /** The real call that kept it. */
  kept?: { callId: string; at: string; minutes: number };
}

/** A sample promise, kept as days from today so the sample family always has all three kinds. */
export interface PastPromise {
  id: string;
  byId: string;
  toId: string;
  /** Negative for the past. */
  daysFromNow: number;
  /** Clock time in India, as "18:00". */
  time: string;
}

export interface FamilySnapshot {
  you: Member;
  members: Member[];
  words: Word[];
  bonds: Bond[];
  booked: BookedCall[];
  bulletin: Bulletin;
  week: { realCalls: number; minutesTogether: number; streakWeeks: number };
  /** Real calls, newest first. */
  calls: CallEntry[];
  /** Word the family has sent back, newest first. */
  replies: SentReply[];
  /** Only the sample family has these; a snapshot turns them into calls. */
  pastCalls?: PastCall[];
  /** Promised calls as booking slips: what is due or open first, then what is settled. */
  slips: Slip[];
  /** How many promises in a row have been kept. */
  keptInARow: number;
  /** Only the sample family has these; a snapshot turns them into slips. */
  pastPromises?: PastPromise[];
  /** Things she has said she needs, newest word first. */
  needs: Need[];
  /** Only the sample family has these: what its elders said in earlier weeks, for the memory to draw on. */
  pastFacts?: PastFact[];
  /** Only the sample family has these. */
  pastNeeds?: PastNeed[];
}
