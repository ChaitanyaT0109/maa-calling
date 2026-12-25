import type { FamilySnapshot } from "@/lib/domain/types";
import { getStrings, type UiLang } from "@/lib/i18n";
import { CountUp } from "./CountUp";

/** The one deep green block on the family side: the week, in real calls between people. */
export function WeekBlock({
  week,
  lang,
  delayMs = 140,
}: {
  week: FamilySnapshot["week"];
  lang: UiLang;
  delayMs?: number;
}) {
  const t = getStrings(lang);
  return (
    <section
      className="grain animate-rise rounded-card bg-leaf p-6 text-paper shadow-card"
      style={{ animationDelay: `${delayMs}ms` }}
      aria-labelledby="week"
    >
      <h2 id="week" className="text-xs font-semibold uppercase tracking-[0.2em] text-marigold">
        {t.family.weekTitle}
      </h2>
      <div className="mt-4 flex items-end gap-6">
        <p>
          <CountUp value={week.realCalls} className="font-display text-6xl font-semibold !leading-none text-marigold" />
          <span className="mt-1 block text-sm text-paper/80">{t.family.realCalls}</span>
        </p>
        <p>
          <CountUp value={week.minutesTogether} className="font-display text-6xl font-semibold !leading-none" />
          <span className="mt-1 block text-sm text-paper/80">{t.family.minutesTogether}</span>
        </p>
      </div>
      {week.streakWeeks > 0 ? (
        <p className="mt-4 rounded-xl bg-marigold px-3.5 py-2.5 text-sm font-semibold text-ink">
          {t.family.streak(week.streakWeeks)}
        </p>
      ) : null}
      <p className="mt-3 text-xs leading-5 text-paper/70">{t.family.notCounted}</p>
    </section>
  );
}
