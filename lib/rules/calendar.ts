/**
 * A promised call as a calendar file, so it can sit in the calendar of the
 * one who promised it, with a reminder ten minutes before.
 */
const pad = (value: number) => String(value).padStart(2, "0");

/** A moment as iCalendar writes it, in UTC: 20261227T123000Z. */
function stamp(at: Date): string {
  return (
    `${at.getUTCFullYear()}${pad(at.getUTCMonth() + 1)}${pad(at.getUTCDate())}` +
    `T${pad(at.getUTCHours())}${pad(at.getUTCMinutes())}${pad(at.getUTCSeconds())}Z`
  );
}

/** Text as iCalendar wants it: commas, semicolons, backslashes and new lines escaped. */
function text(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

export function calendarFile(input: {
  id: string;
  at: Date;
  /** "Call Amma". */
  title: string;
  /** A line about where it came from. */
  about: string;
  now: Date;
  minutes?: number;
}): string {
  const end = new Date(input.at.getTime() + (input.minutes ?? 20) * 60_000);
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Maa Calling//Booking slip//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${input.id}@maa-calling`,
    `DTSTAMP:${stamp(input.now)}`,
    `DTSTART:${stamp(input.at)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${text(input.title)}`,
    `DESCRIPTION:${text(input.about)}`,
    "BEGIN:VALARM",
    "TRIGGER:-PT10M",
    "ACTION:DISPLAY",
    `DESCRIPTION:${text(input.title)}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}
