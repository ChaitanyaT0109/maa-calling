import { ClockIcon } from "@/components/ui/Icons";
import { nameIn } from "@/lib/domain/display";
import type { Member, SentReply } from "@/lib/domain/types";
import { clockTime } from "@/lib/domain/when";
import { getStrings, scriptTag, speechLangFor, type UiLang } from "@/lib/i18n";
import { madeByRule } from "@/lib/pipeline/promiseWord";

/**
 * The word the family sent back, and where it has got to: on its way to her
 * screen, or heard, with the time she pressed Listen. This is the half of the
 * loop a sender never sees in an ordinary message app.
 */
export function WordBack({
  reply,
  to,
  from,
  mine,
  lang,
  promise = false,
  className = "",
}: {
  /** This word carried a promise to call, whose time is worded by rule where the rules can. */
  promise?: boolean;
  reply: SentReply;
  to: Member;
  /** Who wrote it, when someone other than the reader did. */
  from?: Member;
  mine: boolean;
  lang: UiLang;
  className?: string;
}) {
  const t = getStrings(lang);
  const toName = nameIn(to, lang);
  const title = mine || !from ? t.wordBack.title : t.wordBack.titleFrom(nameIn(from, lang));
  const status = !reply.heard
    ? t.wordBack.onItsWay(toName)
    : reply.heardAt
      ? t.wordBack.heardAt(toName, clockTime(new Date(reply.heardAt)))
      : t.wordBack.heard(toName);

  return (
    <section
      aria-label={title}
      // Keyed by whether she has heard it, so the tick draws when that changes.
      key={reply.heard ? "heard" : "waiting"}
      className={`rounded-card border p-5 shadow-card sm:p-6 ${
        reply.heard ? "border-leaf/20 bg-leaf-tint" : "border-marigold/40 bg-marigold-tint/55"
      } ${className}`}
    >
      <h2
        className={`text-xs font-semibold uppercase tracking-[0.2em] ${reply.heard ? "text-leaf" : "text-marigold-deep"}`}
      >
        {title}
      </h2>
      <p className="mt-2.5 font-display text-lg italic leading-7 text-ink">{reply.text}</p>
      <p lang={scriptTag(reply.spoken)} className="mt-1 text-[0.95rem] leading-7 text-ink-soft">
        {reply.spoken}
      </p>
      {/* Which model did what, said where the work shows. */}
      <p className="mt-1 text-xs leading-5 text-ink-faint">
        {promise && madeByRule(speechLangFor(to.lang))
          ? t.wordBack.byRule(t.languages[speechLangFor(to.lang)])
          : t.wordBack.madeBy(t.languages[speechLangFor(to.lang)])}
      </p>
      <p
        role="status"
        className={`mt-3.5 flex items-center gap-2 font-semibold ${reply.heard ? "text-leaf" : "text-marigold-deep"}`}
      >
        {reply.heard ? (
          <svg width="20" height="20" viewBox="0 0 16 16" aria-hidden="true" className="shrink-0">
            <circle cx="8" cy="8" r="7.1" fill="none" stroke="currentColor" strokeWidth="1.4" />
            <path
              className="tick-draw"
              d="M4.5 8.3l2.4 2.4 4.6-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        ) : (
          <ClockIcon size={20} className="shrink-0" />
        )}
        {status}
      </p>
    </section>
  );
}
