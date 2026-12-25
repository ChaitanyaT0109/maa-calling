import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Avatar } from "@/components/family/Avatar";
import { CallCard } from "@/components/family/CallCard";
import { CountUp } from "@/components/family/CountUp";
import { FamilyRing } from "@/components/family/FamilyRing";
import { LiveWords } from "@/components/family/LiveWords";
import { RadioCard } from "@/components/family/RadioCard";
import { DialLoader } from "@/components/motion/DialLoader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { TourGuide } from "@/components/tour/TourGuide";
import { ButtonLink } from "@/components/ui/Button";
import { CheckIcon, ClockIcon, RadioIcon } from "@/components/ui/Icons";
import { VoiceNote } from "@/components/voice/VoiceNote";
import { nameIn, ownLang, ownScriptName } from "@/lib/domain/display";
import { periodNow } from "@/lib/domain/when";
import { lineFor, whoIs } from "@/lib/auth/session";
import { may } from "@/lib/auth/who";
import { familyFor } from "@/lib/family/resolve";
import { getStrings, isUiLang } from "@/lib/i18n";
import { familiesReady } from "@/lib/people/ready";
import { getStore } from "@/lib/store";

/** A word counts as just arrived for this long after it comes in. */
const FRESH_FOR_MS = 2 * 60 * 1000;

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

  // What the family sees is read when they ask for it, never baked in.
  await connection();
  const now = new Date();
  const who = await whoIs();
  // Her phone has one screen, her dial. Someone signed in with no family yet goes to set one up.
  if (who.kind === "member" && !may(who, "read-family")) {
    redirect(`/${who.member.lang}/call/${who.member.id}`);
  }
  if (who.kind === "account") redirect("/start");
  const view = await familyFor(who);
  const family = await getStore().snapshot(await lineFor(who), now, view.base);
  const memberById = (id: string) => view.byId(id) ?? view.you;
  const canSetUp = view.sample && (await familiesReady());

  const [latest, ...earlier] = family.words;
  // A real family on its first day has people but no word yet.
  const latestFrom = latest ? memberById(latest.fromId) : (view.elders[0] ?? view.you);
  const fresh =
    latest?.arrivedAt !== undefined &&
    now.getTime() - new Date(latest.arrivedAt).getTime() < FRESH_FOR_MS;
  const newestArrival = family.words.find((word) => word.arrivedAt)?.id ?? null;
  const arrived = Object.fromEntries(
    view.elders.map((elder) => [elder.id, t.family.arrived(nameIn(elder, lang))]),
  );

  return (
    <>
      <SiteHeader lang={lang} elder={view.elders[0]} sample={view.sample} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 pb-20 pt-10 sm:px-8 sm:pt-14">
        {canSetUp ? (
          <p className="mb-8 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-line bg-card px-4 py-3 text-[0.95rem] text-ink-soft shadow-card">
            <span>{t.family.sampleNote}</span>
            <Link href="/start" className="font-semibold text-kumkum-deep underline-offset-4 hover:underline">
              {t.family.setUpOwn}
            </Link>
          </p>
        ) : null}
        <header className="animate-rise">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-marigold-deep">
            {t.family.eyebrow}
          </p>
          <h1 className="mt-3 font-display text-4xl font-semibold !leading-tight tracking-tight sm:text-5xl">
            {t.family.greeting(nameIn(family.you, lang), periodNow(now))}
          </h1>
          <p className="mt-3 text-lg text-ink-soft">
            {latest ? t.family.leftWord(nameIn(latestFrom, lang)) : t.family.noWordTitle}
          </p>
        </header>

        <div className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
          <div className="space-y-8">
            {/* Keyed by the word, so a new one mounts fresh and can drop in. */}
            {latest ? (
              <div
                key={latest.id}
                className={fresh ? "" : "animate-rise"}
                style={fresh ? undefined : { animationDelay: "80ms" }}
              >
                <CallCard
                  word={latest}
                  from={latestFrom}
                  you={family.you}
                  lang={lang}
                  fresh={fresh}
                  sample={view.sample}
                />
              </div>
            ) : (
              <section className="animate-rise rounded-card border border-dashed border-line bg-card p-8 text-center shadow-card sm:p-12">
                <Avatar member={latestFrom} size="lg" label={nameIn(latestFrom, lang)} />
                <h2 className="mt-5 font-display text-2xl font-semibold !leading-snug tracking-tight sm:text-3xl">
                  {t.family.noWordTitle}
                </h2>
                <p className="mx-auto mt-3 max-w-md text-lg leading-8 text-ink-soft">
                  {t.family.noWordBody(nameIn(latestFrom, lang))}
                </p>
                <div className="mt-7 flex justify-center">
                  <ButtonLink href="/start" variant="solid" size="lg">
                    {t.family.people}
                  </ButtonLink>
                </div>
              </section>
            )}

            {earlier.length > 0 ? (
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
                          src={word.audioUrl}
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
            ) : null}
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
                  <CountUp
                    value={family.week.realCalls}
                    className="font-display text-6xl font-semibold !leading-none text-marigold"
                  />
                  <span className="mt-1 block text-sm text-paper/80">
                    {t.family.realCalls}
                  </span>
                </p>
                <p>
                  <CountUp
                    value={family.week.minutesTogether}
                    className="font-display text-6xl font-semibold !leading-none"
                  />
                  <span className="mt-1 block text-sm text-paper/80">
                    {t.family.minutesTogether}
                  </span>
                </p>
              </div>
              {family.week.streakWeeks > 0 ? (
                <p className="mt-4 rounded-xl bg-marigold px-3.5 py-2.5 text-sm font-semibold text-ink">
                  {t.family.streak(family.week.streakWeeks)}
                </p>
              ) : null}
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

            {family.booked.length > 0 ? (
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
            ) : null}

            {/* The bulletin is the sample family's, so it stays with them for now. */}
            {view.sample ? (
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
            ) : null}
          </aside>
        </div>
      </main>
      <LiveWords latestId={newestArrival} arrived={arrived} />
      {view.sample ? (
        <TourGuide
          page="family"
          lang={lang}
          elderId={latestFrom.id}
          elderName={latestFrom.name.en}
        />
      ) : null}
      <SiteFooter />
    </>
  );
}
