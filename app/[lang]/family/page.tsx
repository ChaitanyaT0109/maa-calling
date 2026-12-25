import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Avatar } from "@/components/family/Avatar";
import { CallCard } from "@/components/family/CallCard";
import { FamilyRing } from "@/components/family/FamilyRing";
import { RadioCard } from "@/components/family/RadioCard";
import { DialLoader } from "@/components/motion/DialLoader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { CheckIcon, ClockIcon, RadioIcon } from "@/components/ui/Icons";
import { VoiceNote } from "@/components/voice/VoiceNote";
import { nameIn, ownLang, ownScriptName } from "@/lib/domain/display";
import { family, memberById } from "@/lib/fixtures/family";
import { getStrings, isUiLang } from "@/lib/i18n";

export const metadata: Metadata = { title: "Family page" };

export default function FamilyPage({ params }: PageProps<"/[lang]/family">) {
  return (
    <Suspense fallback={<DialLoader className="flex-1" />}>
      <Family params={params} />
    </Suspense>
  );
}

async function Family({ params }: Pick<PageProps<"/[lang]/family">, "params">) {
  const { lang } = await params;
  if (!isUiLang(lang)) notFound();
  const t = getStrings(lang);

  const [latest, ...earlier] = family.words;
  const latestFrom = memberById(latest.fromId);

  return (
    <>
      <SiteHeader lang={lang} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 pb-20 pt-10 sm:px-8 sm:pt-14">
        <header className="animate-rise">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-marigold-deep">
            {t.family.eyebrow}
          </p>
          <h1 className="mt-3 font-display text-4xl font-semibold !leading-tight tracking-tight sm:text-5xl">
            {t.family.greeting(nameIn(family.you, lang))}
          </h1>
          <p className="mt-3 text-lg text-ink-soft">
            {t.family.leftWord(nameIn(latestFrom, lang))}
          </p>
        </header>

        <div className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
          <div className="space-y-8">
            <div className="animate-rise" style={{ animationDelay: "80ms" }}>
              <CallCard
                word={latest}
                from={latestFrom}
                you={family.you}
                lang={lang}
              />
            </div>

            <section aria-labelledby="earlier">
              <h2
                id="earlier"
                className="text-xs font-semibold uppercase tracking-[0.2em] text-ink-faint"
              >
                {t.family.earlier}
              </h2>
              <ul className="mt-4 space-y-4">
                {earlier.map((word, index) => {
                  const from = memberById(word.fromId);
                  const name = nameIn(from, lang);
                  const ownName = ownScriptName(from, lang);
                  return (
                    <li
                      key={word.id}
                      className="animate-rise rounded-card border border-line bg-card p-5 shadow-card transition-transform duration-300 hover:-translate-y-0.5 sm:p-6"
                      style={{ animationDelay: `${200 + index * 90}ms` }}
                    >
                      <div className="flex items-center gap-3.5">
                        <Avatar member={from} size="md" label={name} />
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold">
                            {name}
                            {ownName ? (
                              <span
                                lang={ownLang(from)}
                                className="font-normal text-ink-faint"
                              >
                                {" "}
                                {ownName}
                              </span>
                            ) : null}
                          </p>
                          <p className="text-sm text-ink-faint">
                            {t.common.from(word.received[lang], from.place[lang])}
                          </p>
                        </div>
                        {word.heard ? (
                          <span className="flex items-center gap-1.5 rounded-full bg-leaf-tint px-3 py-1 text-xs font-semibold text-leaf">
                            <CheckIcon size={14} />
                            {t.family.heard}
                          </span>
                        ) : null}
                      </div>
                      <div className="mt-4">
                        <VoiceNote
                          seed={word.waveSeed}
                          durationSec={word.durationSec}
                          playLabel={t.card.play(name)}
                          pauseLabel={t.card.pause(name)}
                        />
                      </div>
                      <p className="mt-4 border-l-[3px] border-marigold/70 pl-4 font-display text-lg italic leading-8 text-ink-soft">
                        {word.translation[lang]}
                      </p>
                    </li>
                  );
                })}
              </ul>
            </section>
          </div>

          <aside className="space-y-6">
            {/* The one deep green block on this page: the week, in real calls. */}
            <section
              className="grain animate-rise rounded-card bg-leaf p-6 text-paper shadow-card"
              style={{ animationDelay: "140ms" }}
              aria-labelledby="week"
            >
              <h2
                id="week"
                className="text-xs font-semibold uppercase tracking-[0.2em] text-marigold"
              >
                {t.family.weekTitle}
              </h2>
              <div className="mt-4 flex items-end gap-6">
                <p>
                  <span className="font-display text-6xl font-semibold !leading-none text-marigold">
                    {family.week.realCalls}
                  </span>
                  <span className="mt-1 block text-sm text-paper/80">
                    {t.family.realCalls}
                  </span>
                </p>
                <p>
                  <span className="font-display text-6xl font-semibold !leading-none">
                    {family.week.minutesTogether}
                  </span>
                  <span className="mt-1 block text-sm text-paper/80">
                    {t.family.minutesTogether}
                  </span>
                </p>
              </div>
              <p className="mt-4 rounded-xl bg-marigold px-3.5 py-2.5 text-sm font-semibold text-ink">
                {t.family.streak(family.week.streakWeeks)}
              </p>
              <p className="mt-3 text-xs leading-5 text-paper/70">
                {t.family.notCounted}
              </p>
            </section>

            <section
              className="animate-rise rounded-card border border-line bg-card p-6 shadow-card"
              style={{ animationDelay: "200ms" }}
              aria-labelledby="ring"
            >
              <h2
                id="ring"
                className="text-xs font-semibold uppercase tracking-[0.2em] text-ink-faint"
              >
                {t.family.ringTitle}
              </h2>
              <div className="mt-5">
                <FamilyRing
                  bonds={family.bonds}
                  members={family.members}
                  lang={lang}
                />
              </div>
            </section>

            <section
              className="animate-rise rounded-card border border-line bg-card p-6 shadow-card"
              style={{ animationDelay: "260ms" }}
              aria-labelledby="booked"
            >
              <h2
                id="booked"
                className="text-xs font-semibold uppercase tracking-[0.2em] text-ink-faint"
              >
                {t.family.promisedTitle}
              </h2>
              <ul className="mt-4 space-y-4">
                {family.booked.map((call) => {
                  const withMember = memberById(call.withId);
                  return (
                    <li key={call.id} className="flex gap-3.5">
                      <span className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl bg-marigold-tint text-marigold-deep">
                        <ClockIcon size={20} />
                      </span>
                      <div className="min-w-0">
                        <p className="font-semibold">
                          {nameIn(withMember, lang)}
                        </p>
                        <p className="text-sm text-ink-soft">{call.when[lang]}</p>
                        <p className="mt-1 font-display text-[0.95rem] italic text-ink-soft">
                          {call.plan[lang]}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>

            <div className="animate-rise" style={{ animationDelay: "320ms" }}>
              <RadioCard bulletin={family.bulletin} lang={lang} />
              <p className="mt-3 text-right">
                <Link
                  href={`/${lang}/radio`}
                  className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold text-leaf transition-colors hover:bg-leaf-tint"
                >
                  <RadioIcon size={18} />
                  {t.radio.title}
                </Link>
              </p>
            </div>
          </aside>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
