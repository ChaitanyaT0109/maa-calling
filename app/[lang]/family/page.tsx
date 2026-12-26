import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { QuietPhone } from "@/components/art/QuietPhone";
import { Avatar } from "@/components/family/Avatar";
import { BookingSlip } from "@/components/family/BookingSlip";
import { CallCard } from "@/components/family/CallCard";
import { FamilyRing } from "@/components/family/FamilyRing";
import { LiveWords } from "@/components/family/LiveWords";
import { NeedsList, type NeedGroup } from "@/components/family/NeedsList";
import { PaperCard } from "@/components/family/PaperCard";
import { SlipActions } from "@/components/family/SlipActions";
import { WeekBlock } from "@/components/family/WeekBlock";
import { WordBack } from "@/components/family/WordBack";
import { DialLoader } from "@/components/motion/DialLoader";
import { SidesSwitch } from "@/components/site/SidesSwitch";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { TourGuide } from "@/components/tour/TourGuide";
import { ButtonLink } from "@/components/ui/Button";
import { CheckIcon, HeadsetIcon } from "@/components/ui/Icons";
import { VoiceNote } from "@/components/voice/VoiceNote";
import { nameIn, ownLang, ownScriptName } from "@/lib/domain/display";
import { dayLabel, daysFromToday, periodNow, whenLabel } from "@/lib/domain/when";
import { lineFor, whoIs } from "@/lib/auth/session";
import { may } from "@/lib/auth/who";
import { familyFor } from "@/lib/family/resolve";
import { getStrings, isUiLang } from "@/lib/i18n";
import { familiesReady } from "@/lib/people/ready";
import { talksToday } from "@/lib/operator/budget";
import { operatorMode, operatorRules } from "@/lib/operator/config";
import { minutesUsed } from "@/lib/rules/operator";
import { defaultMeter } from "@/lib/sarvam/meter";
import { getStore } from "@/lib/store";

/** A word counts as just arrived for this long after it comes in. */
const FRESH_FOR_MS = 2 * 60 * 1000;

export const metadata: Metadata = { title: "Today" };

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
  // The newest word the family sent back, and whether she has heard it yet.
  const [sent] = family.replies;
  const sentBy = sent?.fromId ? view.byId(sent.fromId) : undefined;
  const wordBack = sent
    ? {
        reply: sent,
        to: memberById(sent.toId),
        from: sentBy,
        mine: !sent.fromId || sent.fromId === family.you.id,
        lang,
        // A word that carried a promise says how its time was worded.
        promise: family.slips.some((slip) => slip.replyId === sent.id),
      }
    : null;
  const waiting = family.replies.filter((reply) => !reply.heard).map((reply) => reply.id);
  // The next call someone has promised: due first, then the soonest still to come.
  const nextSlip = family.slips.find((slip) => slip.status === "due" || slip.status === "open");
  const nextCall = nextSlip
    ? {
        slip: nextSlip,
        by: memberById(nextSlip.byId),
        to: memberById(nextSlip.toId),
        told: family.replies.find((reply) => reply.id === nextSlip.replyId),
      }
    : null;
  // Her card stops offering a promise once a call to her is promised.
  const promisedToHer =
    nextSlip && latest && nextSlip.toId === latestFrom.id
      ? whenLabel(new Date(nextSlip.at), now, lang, { today: t.slip.today, tomorrow: t.slip.tomorrow })
      : undefined;
  // What she has said she needs, under each elder's name, in the order she said them.
  const papers = new Set(family.words.filter((word) => word.paper).map((word) => word.id));
  const saidWhen = (at: Date, fromPaper: boolean) => {
    const days = daysFromToday(at, now);
    if (fromPaper) return days === 0 ? t.needs.paperToday : days === -1 ? t.needs.paperYesterday : t.needs.paperOn(dayLabel(at, lang));
    return days === 0 ? t.needs.saidToday : days === -1 ? t.needs.saidYesterday : t.needs.saidOn(dayLabel(at, lang));
  };
  const needGroups: NeedGroup[] = view.elders
    .map((elder) => {
      const own = ownLang(elder);
      return {
        elder,
        rows: family.needs
          .filter((need) => need.fromId === elder.id)
          .map((need) => {
            const by = need.doneBy ? view.byId(need.doneBy) : undefined;
            return {
              id: need.id,
              thing: need.text[lang],
              own: own === lang ? undefined : need.text[own],
              said: saidWhen(new Date(need.at), Boolean(need.wordId && (papers.has(need.wordId) || /-p-/.test(need.wordId)))),
              done: Boolean(need.doneAt),
              doneLabel: !need.doneAt
                ? undefined
                : need.doneBy === family.you.id
                  ? t.needs.doneByYou
                  : by
                    ? t.needs.doneBy(nameIn(by, lang))
                    : t.needs.done,
            };
          }),
      };
    })
    .filter((group) => group.rows.length > 0);
  // The operator's minutes for today, for whoever runs this family (and for a visitor looking at the sample).
  const operator =
    operatorMode() !== "off" && (view.sample || may(who, "manage"))
      ? await talksToday(defaultMeter())
          .then((talks) => ({ used: minutesUsed(talks), cap: operatorRules().minutesPerDay }))
          .catch(() => null)
      : null;
  const nextCallBlock = nextCall ? (
    <section aria-labelledby="next-call">
      <h2 id="next-call" className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-ink-faint">
        {t.slip.next}
      </h2>
      <BookingSlip slip={nextCall.slip} by={nextCall.by} to={nextCall.to} lang={lang} now={now} told={nextCall.told}>
        <SlipActions
          slipId={nextCall.slip.id}
          status={nextCall.slip.status}
          you={family.you}
          elder={nextCall.to}
          lang={lang}
          sample={view.sample}
        />
      </BookingSlip>
    </section>
  ) : null;
  return (
    <>
      <SiteHeader lang={lang} elder={view.elders[0]} sample={view.sample} tabs />
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 pb-20 pt-8 sm:px-8 sm:pt-12">
        {view.sample && view.elders[0] ? (
          <div className="mb-8">
            <SidesSwitch lang={lang} you={family.you} elder={view.elders[0]} side="family" setUp={canSetUp} />
          </div>
        ) : null}
        <header className="animate-rise">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-marigold-deep">
            {t.nav.today}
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
                {latest.paper ? (
                  <PaperCard word={latest} from={latestFrom} you={family.you} lang={lang} fresh={fresh} sample={view.sample} promised={promisedToHer} />
                ) : (
                  <CallCard
                    word={latest}
                    from={latestFrom}
                    you={family.you}
                    lang={lang}
                    fresh={fresh}
                    sample={view.sample}
                    promised={promisedToHer}
                  />
                )}
              </div>
            ) : (
              <section className="animate-rise rounded-card border border-dashed border-line bg-card p-8 text-center shadow-card sm:p-12">
                <QuietPhone className="mx-auto" />
                <div className="mt-4 flex justify-center">
                  <Avatar member={latestFrom} size="md" label={nameIn(latestFrom, lang)} />
                </div>
                <h2 className="mt-5 font-display text-2xl font-semibold !leading-snug tracking-tight sm:text-3xl">
                  {t.family.noWordTitle}
                </h2>
                <p className="mx-auto mt-3 max-w-md text-lg leading-8 text-ink-soft">
                  {t.family.noWordBody(nameIn(latestFrom, lang))}
                </p>
                <div className="mt-7 flex justify-center">
                  <ButtonLink href={`/${lang}/family/people`} variant="solid" size="lg">
                    {t.family.people}
                  </ButtonLink>
                </div>
              </section>
            )}

            {/* On a phone these sit under her card; on a laptop they move to the side column. */}
            <NeedsList groups={needGroups} you={family.you} lang={lang} className="animate-rise lg:hidden" />
            {nextCallBlock ? <div className="lg:hidden">{nextCallBlock}</div> : null}
            {wordBack ? <WordBack {...wordBack} className="animate-rise lg:hidden" /> : null}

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
                        {word.paper ? <span className="font-semibold not-italic text-ink">{word.paper.title[lang]}. </span> : null}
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
            <WeekBlock week={family.week} lang={lang} />

            <NeedsList groups={needGroups} you={family.you} lang={lang} className="hidden animate-rise lg:block" />

            {nextCallBlock ? <div className="hidden lg:block">{nextCallBlock}</div> : null}

            {wordBack ? <WordBack {...wordBack} className="hidden animate-rise lg:block" /> : null}

            {operator ? (
              <section className="animate-rise rounded-card border border-line bg-card p-5 shadow-card sm:p-6" aria-label={t.family.operatorToday(operator.used, operator.cap)}>
                <p className="flex items-center gap-2.5 font-semibold">
                  <HeadsetIcon size={20} className="shrink-0 text-leaf" />
                  {t.family.operatorToday(operator.used, operator.cap)}
                </p>
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-paper-deep" aria-hidden="true">
                  <div
                    className="h-full rounded-full bg-marigold"
                    style={{ width: `${Math.min(100, operator.cap > 0 ? (operator.used / operator.cap) * 100 : 100)}%` }}
                  />
                </div>
                <p className="mt-3 text-xs leading-5 text-ink-faint">{t.family.operatorHelp}</p>
              </section>
            ) : null}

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
          </aside>
        </div>
      </main>
      <LiveWords latestId={newestArrival} arrived={arrived} waiting={waiting} />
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
