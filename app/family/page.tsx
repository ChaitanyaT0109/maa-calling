import type { Metadata } from "next";
import { Avatar } from "@/components/family/Avatar";
import { CallCard } from "@/components/family/CallCard";
import { FamilyRing } from "@/components/family/FamilyRing";
import { RadioCard } from "@/components/family/RadioCard";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { CheckIcon, ClockIcon } from "@/components/ui/Icons";
import { VoiceNote } from "@/components/voice/VoiceNote";
import { family, memberById } from "@/lib/fixtures/family";

export const metadata: Metadata = { title: "Family page" };

export default function FamilyPage() {
  const [latest, ...earlier] = family.words;
  const latestFrom = memberById(latest.fromId);

  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 pb-20 pt-10 sm:px-8 sm:pt-14">
        <header className="animate-rise">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-marigold-deep">
            Family page
          </p>
          <h1 className="mt-3 font-display text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
            Good evening, {family.you.name}.
          </h1>
          <p className="mt-3 text-lg text-ink-soft">
            {latestFrom.name} left word for you this morning.
          </p>
        </header>

        <div className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
          <div className="space-y-8">
            <div className="animate-rise" style={{ animationDelay: "80ms" }}>
              <CallCard word={latest} from={latestFrom} you={family.you} />
            </div>

            <section aria-labelledby="earlier">
              <h2
                id="earlier"
                className="text-xs font-semibold uppercase tracking-[0.2em] text-ink-faint"
              >
                Earlier word from home
              </h2>
              <ul className="mt-4 space-y-4">
                {earlier.map((word, index) => {
                  const from = memberById(word.fromId);
                  return (
                    <li
                      key={word.id}
                      className="animate-rise rounded-card border border-line bg-card p-5 shadow-card transition-transform duration-300 hover:-translate-y-0.5 sm:p-6"
                      style={{ animationDelay: `${200 + index * 90}ms` }}
                    >
                      <div className="flex items-center gap-3.5">
                        <Avatar member={from} size="md" />
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold">
                            {from.name}{" "}
                            <span lang="te" className="font-normal text-ink-faint">
                              {from.nativeName}
                            </span>
                          </p>
                          <p className="text-sm text-ink-faint">
                            {word.receivedLabel} from {from.place}
                          </p>
                        </div>
                        {word.heard ? (
                          <span className="flex items-center gap-1.5 rounded-full bg-leaf-tint px-3 py-1 text-xs font-semibold text-leaf">
                            <CheckIcon size={14} />
                            Heard
                          </span>
                        ) : null}
                      </div>
                      <div className="mt-4">
                        <VoiceNote
                          seed={word.waveSeed}
                          durationSec={word.durationSec}
                          label={`${from.name}'s message`}
                        />
                      </div>
                      <p className="mt-4 border-l-[3px] border-marigold/70 pl-4 font-display text-lg italic leading-8 text-ink-soft">
                        {word.translation}
                      </p>
                    </li>
                  );
                })}
              </ul>
            </section>
          </div>

          <aside className="space-y-6">
            <section
              className="animate-rise rounded-card border border-line bg-card p-6 shadow-card"
              style={{ animationDelay: "140ms" }}
              aria-labelledby="week"
            >
              <h2
                id="week"
                className="text-xs font-semibold uppercase tracking-[0.2em] text-ink-faint"
              >
                This week, between people
              </h2>
              <div className="mt-4 flex items-end gap-6">
                <p>
                  <span className="font-display text-6xl font-semibold leading-none text-leaf">
                    {family.week.realCalls}
                  </span>
                  <span className="mt-1 block text-sm text-ink-soft">
                    real calls
                  </span>
                </p>
                <p>
                  <span className="font-display text-6xl font-semibold leading-none">
                    {family.week.minutesTogether}
                  </span>
                  <span className="mt-1 block text-sm text-ink-soft">
                    minutes together
                  </span>
                </p>
              </div>
              <p className="mt-4 rounded-xl bg-marigold-tint px-3.5 py-2.5 text-sm font-medium text-marigold-deep">
                {family.week.streakWeeks} weeks in a row with a call home.
              </p>
              <p className="mt-3 text-xs leading-5 text-ink-faint">
                Time spent talking to the operator is never counted here.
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
                Your family ring
              </h2>
              <div className="mt-5">
                <FamilyRing bonds={family.bonds} members={family.members} />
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
                Calls you have promised
              </h2>
              <ul className="mt-4 space-y-4">
                {family.booked.map((call) => {
                  const withMember = memberById(call.withId);
                  return (
                    <li key={call.id} className="flex gap-3.5">
                      <span className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl bg-kumkum-tint text-kumkum">
                        <ClockIcon size={20} />
                      </span>
                      <div className="min-w-0">
                        <p className="font-semibold">
                          {withMember.name}, {call.whenLabel}
                        </p>
                        <p lang="te" className="text-sm text-ink-faint">
                          {call.native}
                        </p>
                        <p className="mt-1 font-display text-[0.95rem] italic text-ink-soft">
                          {call.plan}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>

            <div className="animate-rise" style={{ animationDelay: "320ms" }}>
              <RadioCard bulletin={family.bulletin} />
            </div>
          </aside>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
