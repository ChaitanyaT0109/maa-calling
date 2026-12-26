import type { ReactNode } from "react";
import { nameIn } from "@/lib/domain/display";
import type { Member, SentReply, Slip } from "@/lib/domain/types";
import { clockTime, whenLabel } from "@/lib/domain/when";
import { getStrings, type UiLang } from "@/lib/i18n";

/** A slip counts as just written for this long, and has its lines filled in as it arrives. */
const FRESH_FOR_MS = 2 * 60 * 1000;

const look = {
  open: { paper: "bg-card", edge: "border-line", head: "text-ink-faint" },
  due: { paper: "bg-card", edge: "border-kumkum/70", head: "text-kumkum-deep" },
  kept: { paper: "bg-leaf-tint", edge: "border-leaf/25", head: "text-leaf" },
  missed: { paper: "bg-kumkum-tint", edge: "border-kumkum/25", head: "text-kumkum-deep" },
} as const;

/**
 * A promised call, written the way a trunk call once was: from, to, and when.
 * It is stamped "Line through" when the real call is counted, and says so
 * plainly when the time passes without one.
 */
export function BookingSlip({
  slip,
  by,
  to,
  lang,
  now,
  told,
  children,
}: {
  slip: Slip;
  /** Who promised, and whom. */
  by: Member;
  to: Member;
  lang: UiLang;
  now: Date;
  /** The word that told her, when the page has it: says whether she has heard it. */
  told?: SentReply;
  /** What can be done with this slip: call, add to a calendar, book again. */
  children?: ReactNode;
}) {
  const t = getStrings(lang);
  const style = look[slip.status];
  const toName = nameIn(to, lang);
  const fresh = slip.madeAt !== undefined && now.getTime() - new Date(slip.madeAt).getTime() < FRESH_FOR_MS;
  const withPlace = (member: Member) => [nameIn(member, lang), member.place[lang]].filter(Boolean).join(", ");
  const words = { today: t.slip.today, tomorrow: t.slip.tomorrow };

  const rows: [string, string][] = [
    [t.slip.from, withPlace(by)],
    [t.slip.to, withPlace(to)],
    [t.slip.when, whenLabel(new Date(slip.at), now, lang, words)],
  ];
  if (slip.kept) rows.push([t.slip.call, t.slip.callLine(clockTime(new Date(slip.kept.at)), slip.kept.minutes)]);

  const toldLine = !told
    ? slip.replyId
      ? t.slip.told(toName)
      : null
    : !told.heard
      ? t.slip.told(toName)
      : told.heardAt
        ? t.slip.heardAt(toName, clockTime(new Date(told.heardAt)))
        : t.wordBack.heard(toName);

  return (
    <article
      aria-label={`${t.slip.title} ${t.slip.no(slip.no)}`}
      className={`relative flex h-full flex-col shadow-card ${fresh ? "animate-rise" : ""}`}
    >
      {/* The torn top of a slip pulled from a pad. */}
      <div className={`slip-edge h-3 ${style.paper}`} aria-hidden="true" />
      <div className={`grain flex flex-1 flex-col border-x border-b px-5 pb-5 pt-3 ${style.paper} ${style.edge}`}>
        <header className={`flex items-baseline justify-between gap-3 border-b-2 border-dashed border-line pb-2.5 text-[0.7rem] font-bold uppercase tracking-[0.2em] ${style.head}`}>
          <span>{slip.status === "open" ? t.slip.title : t.slip.status[slip.status]}</span>
          <span className="text-ink-faint">{t.slip.no(slip.no)}</span>
        </header>

        <dl className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] gap-x-5 gap-y-2">
          {rows.map(([label, value], index) => (
            <div key={label} className="contents">
              <dt className="pt-1 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-ink-faint">{label}</dt>
              <dd className="border-b border-dotted border-line pb-0.5 font-display text-[1.05rem] leading-7">
                <span className={fresh ? "slip-typed inline-block" : ""} style={fresh ? { animationDelay: `${250 + index * 320}ms` } : undefined}>
                  {value}
                </span>
              </dd>
            </div>
          ))}
        </dl>

        {toldLine && slip.status !== "missed" ? (
          <p className="mt-3 text-sm font-medium text-leaf">{toldLine}</p>
        ) : null}
        {slip.status === "missed" ? <p className="mt-3 text-sm text-ink-soft">{t.slip.missedNote}</p> : null}

        {children ? <div className="mt-4">{children}</div> : null}

        {slip.status === "open" || slip.status === "kept" ? (
          <p className={`${children ? "mt-3" : "mt-4"} flex flex-1 items-end justify-end`}>
            <span
              className={`slip-stamp inline-block rounded-md border-2 px-2.5 py-0.5 text-sm font-bold ${
                slip.status === "kept" ? "slip-thump border-leaf text-leaf" : "border-marigold-deep/70 text-marigold-deep"
              }`}
            >
              {t.slip.stamp[slip.status]}
            </span>
          </p>
        ) : null}
      </div>
    </article>
  );
}
