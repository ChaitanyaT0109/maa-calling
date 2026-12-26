/**
 * How a moment is worded on a card: "Today, 9:40 AM", in each reading
 * language, always in India time. Also the postmark stamped on the card.
 */
import type { Localized, UiLang } from "../i18n/languages";
import { periodOf } from "../rules/callTime";

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

const DAY_WORDS: Record<UiLang, { today: string; yesterday: string }> = {
  en: { today: "Today", yesterday: "Yesterday" },
  hi: { today: "आज", yesterday: "कल" },
  te: { today: "ఈ రోజు", yesterday: "నిన్న" },
  ta: { today: "இன்று", yesterday: "நேற்று" },
  kn: { today: "ಇಂದು", yesterday: "ನಿನ್ನೆ" },
};

export type Period = ReturnType<typeof periodOf>;

const PERIOD_WORDS: Record<Exclude<UiLang, "en">, Record<Period, string>> = {
  hi: { morning: "सुबह", afternoon: "दोपहर", evening: "शाम", night: "रात" },
  te: { morning: "ఉదయం", afternoon: "మధ్యాహ్నం", evening: "సాయంత్రం", night: "రాత్రి" },
  ta: { morning: "காலை", afternoon: "மதியம்", evening: "மாலை", night: "இரவு" },
  kn: { morning: "ಬೆಳಿಗ್ಗೆ", afternoon: "ಮಧ್ಯಾಹ್ನ", evening: "ಸಂಜೆ", night: "ರಾತ್ರಿ" },
};

const LOCALES: Record<UiLang, string> = {
  en: "en-IN",
  hi: "hi-IN",
  te: "te-IN",
  ta: "ta-IN",
  kn: "kn-IN",
};

const MONTHS = [
  "JAN", "FEB", "MAR", "APR", "MAY", "JUN",
  "JUL", "AUG", "SEP", "OCT", "NOV", "DEC",
];

/** The wall clock in India at this instant. */
function ist(at: Date) {
  const shifted = new Date(at.getTime() + IST_OFFSET_MS);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth(),
    day: shifted.getUTCDate(),
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
    /** Whole days since 1970, counted on India's calendar. */
    dayNumber: Math.floor(shifted.getTime() / DAY_MS),
  };
}

/** Morning, afternoon, evening or night in India at this instant. */
export function periodNow(now: Date): Period {
  return periodOf(ist(now).hour);
}

/** Days between two instants on India's calendar: 0 is the same day. */
export function daysApart(earlier: Date, later: Date): number {
  return ist(later).dayNumber - ist(earlier).dayNumber;
}

/** "Today, 9:40 AM" in every reading language. */
export function receivedLabel(at: Date, now: Date): Localized {
  const then = ist(at);
  const ago = daysApart(at, now);
  const minutes = String(then.minute).padStart(2, "0");
  const hour12 = then.hour % 12 === 0 ? 12 : then.hour % 12;
  const period = periodOf(then.hour);

  const label = (lang: UiLang): string => {
    const day =
      ago <= 0
        ? DAY_WORDS[lang].today
        : ago === 1
          ? DAY_WORDS[lang].yesterday
          : new Intl.DateTimeFormat(LOCALES[lang], {
              day: "numeric",
              month: "short",
              timeZone: "Asia/Kolkata",
            }).format(at);
    const time =
      lang === "en"
        ? `${hour12}:${minutes} ${then.hour < 12 ? "AM" : "PM"}`
        : `${PERIOD_WORDS[lang][period]} ${hour12}:${minutes}`;
    return `${day}, ${time}`;
  };

  return { en: label("en"), hi: label("hi"), te: label("te"), ta: label("ta"), kn: label("kn") };
}

/** The stamp on a card: where the word came from and the day it was sent. */
export function postmarkFor(place: string, at: Date): { place: string; date: string } {
  const then = ist(at);
  return {
    place: place.toUpperCase(),
    date: `${then.day} ${MONTHS[then.month]} ${then.year}`,
  };
}

/** The next seven days as India sees them, for telling a model what "Sunday" means. */
export function comingDays(now: Date): { offset: number; label: string }[] {
  return Array.from({ length: 8 }, (_, offset) => {
    const day = new Date(now.getTime() + offset * DAY_MS);
    const label = new Intl.DateTimeFormat("en-IN", {
      weekday: "long",
      day: "numeric",
      month: "long",
      timeZone: "Asia/Kolkata",
    }).format(day);
    return { offset, label };
  });
}

/** The moment it was `time` on the clock in India, `daysAgo` days before now. */
export function istMoment(now: Date, daysAgo: number, time: string): Date {
  const [hours, minutes] = time.split(":").map(Number);
  const today = new Date(now.getTime() + IST_OFFSET_MS);
  return new Date(
    Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - daysAgo, hours, minutes) -
      IST_OFFSET_MS,
  );
}

/** The time on the clock in India, as "7:41 PM". */
export function clockTime(at: Date): string {
  return new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  })
    .format(at)
    .replace(/\s?(am|pm)$/i, (_, half: string) => ` ${half.toUpperCase()}`);
}

/** A day as "25 Dec", in the reader's language and on the calendar in India. */
export function dayLabel(at: Date, lang: UiLang): string {
  return new Intl.DateTimeFormat(LOCALES[lang], { day: "numeric", month: "short", timeZone: "Asia/Kolkata" }).format(at);
}

/** How many days on the calendar in India lie between now and a moment. Negative for the past. */
export function daysFromToday(at: Date, now: Date): number {
  const dayOf = (date: Date) => {
    const local = new Date(date.getTime() + IST_OFFSET_MS);
    return Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate());
  };
  return Math.round((dayOf(at) - dayOf(now)) / DAY_MS);
}

/**
 * A moment as a booking slip prints it: "Today, 6:00 PM", "Tomorrow, 6:00 PM"
 * or "Sun 27 Dec, 6:00 PM", in the reader's language.
 */
export function whenLabel(at: Date, now: Date, lang: UiLang, words: { today: string; tomorrow: string }): string {
  const days = daysFromToday(at, now);
  const day =
    days === 0
      ? words.today
      : days === 1
        ? words.tomorrow
        : new Intl.DateTimeFormat(LOCALES[lang], {
            weekday: "short",
            day: "numeric",
            month: "short",
            timeZone: "Asia/Kolkata",
          }).format(at);
  return `${day}, ${clockTime(at)}`;
}
