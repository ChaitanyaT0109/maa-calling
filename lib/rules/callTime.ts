/**
 * Rules for booking a family call.
 *
 * The model only extracts what the elder said ("tomorrow, six in the evening")
 * as a structured proposal. This file decides whether that time is acceptable
 * and builds the sentence the operator reads back for confirmation.
 * The model never books anything on its own.
 */
import type { Lang } from "../sarvam/config";

/** Languages the operator can read a call time back in. */
export type ReadbackLang = Extract<
  Lang,
  "en-IN" | "hi-IN" | "te-IN" | "ta-IN" | "kn-IN"
>;

export interface CallProposal {
  /** 0 is today, 1 is tomorrow, counted in India time. */
  dayOffset: number;
  /** 24-hour clock, India time. */
  hour: number;
  minute: number;
}

export type RejectReason =
  | "invalid"
  | "past"
  | "too_soon"
  | "too_early"
  | "too_late"
  | "too_far";

export type CallTimeDecision =
  | { ok: true; at: Date; readback: Record<ReadbackLang, string> }
  | { ok: false; reason: RejectReason };

export const CALL_RULES = {
  /** Give the family at least this long to see the request. */
  minLeadMinutes: 15,
  /** No calls before 7:00 or after 21:30. */
  earliestMinuteOfDay: 7 * 60,
  latestMinuteOfDay: 21 * 60 + 30,
  /** Bookings further out than a week are forgotten; ask again later. */
  maxDaysAhead: 7,
} as const;

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export function decideCallTime(
  proposal: CallProposal,
  now: Date,
): CallTimeDecision {
  const { dayOffset, hour, minute } = proposal;
  const whole = [dayOffset, hour, minute].every(Number.isInteger);
  if (!whole || hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    return { ok: false, reason: "invalid" };
  }
  if (dayOffset < 0) return { ok: false, reason: "past" };
  if (dayOffset > CALL_RULES.maxDaysAhead) {
    return { ok: false, reason: "too_far" };
  }

  const minuteOfDay = hour * 60 + minute;
  if (minuteOfDay < CALL_RULES.earliestMinuteOfDay) {
    return { ok: false, reason: "too_early" };
  }
  if (minuteOfDay > CALL_RULES.latestMinuteOfDay) {
    return { ok: false, reason: "too_late" };
  }

  // Work in "India wall clock" time by shifting the instant, then shift back.
  const nowIst = new Date(now.getTime() + IST_OFFSET_MS);
  const midnightIst = Date.UTC(
    nowIst.getUTCFullYear(),
    nowIst.getUTCMonth(),
    nowIst.getUTCDate(),
  );
  const targetIst = midnightIst + dayOffset * DAY_MS + minuteOfDay * 60_000;
  const at = new Date(targetIst - IST_OFFSET_MS);

  const leadMinutes = (at.getTime() - now.getTime()) / 60_000;
  if (leadMinutes < 0) return { ok: false, reason: "past" };
  if (leadMinutes < CALL_RULES.minLeadMinutes) {
    return { ok: false, reason: "too_soon" };
  }

  const weekday = new Date(targetIst).getUTCDay();
  return {
    ok: true,
    at,
    readback: {
      "te-IN": readbackTelugu(dayOffset, weekday, hour, minute),
      "hi-IN": readbackHindi(dayOffset, weekday, hour, minute),
      "ta-IN": readbackTamil(dayOffset, weekday, hour, minute),
      "kn-IN": readbackKannada(dayOffset, weekday, hour, minute),
      "en-IN": readbackEnglish(dayOffset, weekday, hour, minute),
    },
  };
}

/**
 * A moment as a proposal: which day from today, and what the clock in India
 * says. So a time that arrives as a moment goes through the same rules.
 */
export function proposalFor(at: Date, now: Date): CallProposal {
  const local = new Date(at.getTime() + IST_OFFSET_MS);
  const today = new Date(now.getTime() + IST_OFFSET_MS);
  const dayOf = (date: Date) => Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  return {
    dayOffset: Math.round((dayOf(local) - dayOf(today)) / DAY_MS),
    hour: local.getUTCHours(),
    minute: local.getUTCMinutes(),
  };
}

type Period = "morning" | "afternoon" | "evening" | "night";

export function periodOf(hour: number): Period {
  if (hour >= 5 && hour < 12) return "morning";
  if (hour >= 12 && hour < 16) return "afternoon";
  if (hour >= 16 && hour < 20) return "evening";
  return "night";
}

function hour12(hour: number): number {
  const h = hour % 12;
  return h === 0 ? 12 : h;
}

const TE = {
  today: "ఈ రోజు",
  tomorrow: "రేపు",
  days: [
    "ఆదివారం",
    "సోమవారం",
    "మంగళవారం",
    "బుధవారం",
    "గురువారం",
    "శుక్రవారం",
    "శనివారం",
  ],
  period: {
    morning: "ఉదయం",
    afternoon: "మధ్యాహ్నం",
    evening: "సాయంత్రం",
    night: "రాత్రి",
  },
};

const HI = {
  today: "आज",
  tomorrow: "कल",
  days: [
    "रविवार",
    "सोमवार",
    "मंगलवार",
    "बुधवार",
    "गुरुवार",
    "शुक्रवार",
    "शनिवार",
  ],
  period: {
    morning: "सुबह",
    afternoon: "दोपहर",
    evening: "शाम",
    night: "रात",
  },
};

const TA = {
  today: "இன்று",
  tomorrow: "நாளை",
  days: ["ஞாயிறு", "திங்கள்", "செவ்வாய்", "புதன்", "வியாழன்", "வெள்ளி", "சனி"],
  period: {
    morning: "காலை",
    afternoon: "மதியம்",
    evening: "மாலை",
    night: "இரவு",
  },
};

const KN = {
  today: "ಇಂದು",
  tomorrow: "ನಾಳೆ",
  days: [
    "ಭಾನುವಾರ",
    "ಸೋಮವಾರ",
    "ಮಂಗಳವಾರ",
    "ಬುಧವಾರ",
    "ಗುರುವಾರ",
    "ಶುಕ್ರವಾರ",
    "ಶನಿವಾರ",
  ],
  period: {
    morning: "ಬೆಳಿಗ್ಗೆ",
    afternoon: "ಮಧ್ಯಾಹ್ನ",
    evening: "ಸಂಜೆ",
    night: "ರಾತ್ರಿ",
  },
};

const EN_DAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

function readbackTelugu(
  dayOffset: number,
  weekday: number,
  hour: number,
  minute: number,
): string {
  const day =
    dayOffset === 0 ? TE.today : dayOffset === 1 ? TE.tomorrow : TE.days[weekday];
  const time =
    minute === 0
      ? `${hour12(hour)} గంటలకు`
      : `${hour12(hour)} గంటల ${minute} నిమిషాలకు`;
  return `${day} ${TE.period[periodOf(hour)]} ${time}`;
}

function readbackHindi(
  dayOffset: number,
  weekday: number,
  hour: number,
  minute: number,
): string {
  const day =
    dayOffset === 0 ? HI.today : dayOffset === 1 ? HI.tomorrow : HI.days[weekday];
  const time =
    minute === 0
      ? `${hour12(hour)} बजे`
      : `${hour12(hour)} बजकर ${minute} मिनट पर`;
  return `${day} ${HI.period[periodOf(hour)]} ${time}`;
}

function readbackTamil(
  dayOffset: number,
  weekday: number,
  hour: number,
  minute: number,
): string {
  const day =
    dayOffset === 0 ? TA.today : dayOffset === 1 ? TA.tomorrow : TA.days[weekday];
  const time =
    minute === 0
      ? `${hour12(hour)} மணிக்கு`
      : `${hour12(hour)} மணி ${minute} நிமிடத்திற்கு`;
  return `${day} ${TA.period[periodOf(hour)]} ${time}`;
}

function readbackKannada(
  dayOffset: number,
  weekday: number,
  hour: number,
  minute: number,
): string {
  const day =
    dayOffset === 0 ? KN.today : dayOffset === 1 ? KN.tomorrow : KN.days[weekday];
  const time =
    minute === 0
      ? `${hour12(hour)} ಗಂಟೆಗೆ`
      : `${hour12(hour)} ಗಂಟೆ ${minute} ನಿಮಿಷಕ್ಕೆ`;
  return `${day} ${KN.period[periodOf(hour)]} ${time}`;
}

function readbackEnglish(
  dayOffset: number,
  weekday: number,
  hour: number,
  minute: number,
): string {
  const day =
    dayOffset === 0 ? "today" : dayOffset === 1 ? "tomorrow" : EN_DAYS[weekday];
  const mm = minute === 0 ? "" : `:${String(minute).padStart(2, "0")}`;
  const period = periodOf(hour);
  const suffix = period === "night" ? "at night" : `in the ${period}`;
  return `${day} at ${hour12(hour)}${mm} ${suffix}`;
}
