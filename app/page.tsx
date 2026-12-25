import Link from "next/link";
import type { CSSProperties } from "react";
import { Cord } from "@/components/brand/Cord";
import { DialMark } from "@/components/brand/DialMark";
import { Avatar } from "@/components/family/Avatar";
import { CallCard } from "@/components/family/CallCard";
import { RadioCard } from "@/components/family/RadioCard";
import { Opening } from "@/components/motion/Opening";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { ButtonLink } from "@/components/ui/Button";
import {
  HeartIcon,
  LetterIcon,
  PhoneIcon,
  RadioIcon,
  ShieldIcon,
  SparkIcon,
} from "@/components/ui/Icons";
import { family, memberById } from "@/lib/fixtures/family";
import { OPERATOR_LANGUAGES, UI_LANGS, languageInfo } from "@/lib/i18n";

const stats = [
  {
    figure: "76%",
    line: "of Indian elders say the young are too busy to talk. So they wait, and do not call first.",
    source: "HelpAge India, 2025",
  },
  {
    figure: "71%",
    line: "of elders can use a basic phone. Far fewer can use an app. The phone call is the interface.",
    source: "HelpAge India, 2025",
  },
  {
    figure: "16%",
    line: "less loneliness after four weeks of plain, caring phone calls, in a trial of 240 adults.",
    source: "Kahlon et al., JAMA Psychiatry, 2021",
  },
];

const steps = [
  {
    icon: PhoneIcon,
    title: "She leaves word with the operator",
    body: "Amma calls one number from any phone and talks in Telugu or Hindi. No app, no typing, no smartphone.",
    made: "Sarvam Voice Agents",
  },
  {
    icon: HeartIcon,
    title: "You hear her, in her own voice",
    body: "Her voice clip, her words in her script, a translation, and three things to ask her about when you call.",
    made: "Saaras, Sarvam 105B, Prism",
  },
  {
    icon: LetterIcon,
    title: "You send word home",
    body: "Write the way you talk. The operator reads it to her in everyday Telugu on her next call.",
    made: "Mayura, Bulbul",
  },
  {
    icon: RadioIcon,
    title: "Sunday, the family radio",
    body: "Ninety seconds of the week's family news, performed aloud for everyone, in each listener's language.",
    made: "Sarvam 105B, Bulbul",
  },
];

const promises = [
  {
    icon: HeartIcon,
    title: "It never replaces your call",
    body: "Most tools put an AI on the phone with your mother instead of you. This one exists to make you pick up the phone. It counts real calls between people, never minutes with the AI.",
  },
  {
    icon: SparkIcon,
    title: "Rules decide, not the model",
    body: "The models listen and translate. Code checks every call time, reads it back to her to confirm, and acts on fixed thresholds when something sounds urgent.",
  },
  {
    icon: ShieldIcon,
    title: "It will never ask for an OTP",
    body: "No OTP, PIN, bank detail or money, ever, and it says so on the first call. No voice cloning. Every call opens by saying it is an AI and is recorded for the family.",
  },
];

/** Stagger for the hero, as a variable so the opening can hold it back. */
const after = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

export default function Home() {
  const word = family.words[0];
  const amma = memberById(word.fromId);

  return (
    <>
      <Opening />
      <SiteHeader />
      <main className="flex-1">
        {/* Hero */}
        <section className="muggu relative overflow-hidden">
          <div className="mx-auto grid w-full max-w-6xl grid-cols-[minmax(0,1fr)] items-start gap-14 px-5 pb-20 pt-14 sm:px-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:pb-28 lg:pt-16">
            <div className="lg:pt-8">
              <p
                lang="hi"
                className="animate-rise font-display text-2xl font-semibold !leading-snug text-marigold-deep sm:text-3xl"
              >
                माँ की बात, माँ की आवाज़ में।
              </p>
              <h1
                className="mt-4 animate-rise font-display text-[2.6rem] font-semibold leading-[1.08] tracking-tight sm:text-6xl"
                style={after(80)}
              >
                The operator is back. This time she speaks your mother&apos;s
                language.
              </h1>
              <p
                className="mt-6 max-w-xl animate-rise text-lg leading-8 text-ink-soft"
                style={after(160)}
              >
                Families once booked a trunk call through an operator and
                waited to be connected. Maa Calling brings her back as an AI
                whose only job is to get two people talking, then get off the
                line.
              </p>
              <div
                className="mt-9 flex animate-rise flex-col gap-3 sm:flex-row"
                style={after(240)}
              >
                <ButtonLink href="/en/family" variant="call" size="xl">
                  <PhoneIcon size={22} />
                  Open the family page
                </ButtonLink>
                <ButtonLink href="/te/call/amma" variant="outline" size="xl">
                  See Amma&apos;s side
                </ButtonLink>
              </div>

              <p
                className="mt-6 flex animate-rise flex-wrap items-center gap-x-2 gap-y-2 text-sm text-ink-faint"
                style={after(280)}
              >
                <span>Read it in</span>
                {UI_LANGS.map((code) => (
                  <Link
                    key={code}
                    href={`/${code}/family`}
                    lang={code}
                    className="rounded-full border border-line bg-card/70 px-3 py-1 font-medium !leading-normal text-ink transition-colors hover:border-marigold hover:bg-marigold-tint"
                  >
                    {languageInfo(code).nativeName}
                  </Link>
                ))}
              </p>

              {/* The one idea, drawn: two people and the cord between them. */}
              <div
                className="mt-12 flex max-w-lg animate-rise items-center gap-3"
                style={after(320)}
              >
                <div className="flex flex-col items-center gap-1.5">
                  <Avatar member={amma} size="md" />
                  <span className="text-xs font-medium text-ink-faint">
                    {amma.place.en}
                  </span>
                </div>
                <div className="mb-5 min-w-0 flex-1">
                  <Cord draw pulse className="text-kumkum" />
                </div>
                <div className="flex flex-col items-center gap-1.5">
                  <Avatar member={family.you} size="md" />
                  <span className="text-xs font-medium text-ink-faint">
                    {family.you.place.en}
                  </span>
                </div>
              </div>
            </div>

            <div
              className="relative animate-rise lg:pl-4"
              style={after(200)}
            >
              <div
                aria-hidden="true"
                className="absolute -inset-x-4 -bottom-6 top-10 -z-10 rotate-2 rounded-[2rem] bg-marigold/25"
              />
              <CallCard
                word={word}
                from={amma}
                you={family.you}
                lang="en"
                interactive={false}
                className="-rotate-1 shadow-lift transition-transform duration-500 hover:rotate-0"
              />
            </div>
          </div>
        </section>

        {/* Why */}
        <section className="grain bg-leaf text-paper">
          <div className="muggu-light">
            <div className="mx-auto w-full max-w-6xl px-5 py-20 sm:px-8 lg:py-28">
              <p className="reveal text-xs font-semibold uppercase tracking-[0.22em] text-marigold">
                Why this exists
              </p>
              <h2 className="reveal mt-4 max-w-3xl font-display text-4xl font-semibold leading-[1.12] tracking-tight sm:text-5xl">
                She did not call because she thought you were busy.
              </h2>
              <dl className="mt-14 grid gap-10 md:grid-cols-3">
                {stats.map((stat) => (
                  <div key={stat.figure} className="reveal">
                    <dt className="font-display text-7xl font-semibold leading-none text-marigold">
                      {stat.figure}
                    </dt>
                    <dd className="mt-4 text-lg leading-8 text-paper/90">
                      {stat.line}
                      <span className="mt-2 block text-sm text-paper/55">
                        {stat.source}
                      </span>
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="mx-auto w-full max-w-6xl px-5 py-20 sm:px-8 lg:py-28">
          <p className="reveal text-xs font-semibold uppercase tracking-[0.22em] text-marigold-deep">
            How it works
          </p>
          <h2 className="reveal mt-4 max-w-2xl font-display text-4xl font-semibold leading-[1.12] tracking-tight sm:text-5xl">
            One phone number. Four small things.
          </h2>
          <ol className="mt-12 grid gap-5 md:grid-cols-2">
            {steps.map((step, index) => (
              <li
                key={step.title}
                className="reveal group grain relative overflow-hidden rounded-card border border-line bg-card p-7 shadow-card transition-transform duration-300 hover:-translate-y-1"
              >
                <span
                  aria-hidden="true"
                  className="absolute -right-3 -top-7 font-display text-[7rem] font-semibold leading-none text-marigold/20 transition-colors duration-300 group-hover:text-marigold/40"
                >
                  {index + 1}
                </span>
                <span className="flex size-12 items-center justify-center rounded-2xl bg-marigold-tint text-marigold-deep">
                  <step.icon size={24} />
                </span>
                <h3 className="mt-5 font-display text-2xl font-semibold tracking-tight">
                  {step.title}
                </h3>
                <p className="mt-3 leading-7 text-ink-soft">{step.body}</p>
                <p className="mt-5 text-xs font-semibold uppercase tracking-[0.16em] text-ink-faint">
                  {step.made}
                </p>
              </li>
            ))}
          </ol>
        </section>

        {/* Languages */}
        <section className="mx-auto w-full max-w-6xl px-5 pb-20 sm:px-8 lg:pb-28">
          <div className="reveal grain rounded-[2.5rem] border border-line bg-card p-8 shadow-card sm:p-12">
            <div className="grid items-center gap-10 lg:grid-cols-[1fr_1.1fr]">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-marigold-deep">
                  One family, many languages
                </p>
                <h2 className="mt-4 font-display text-4xl font-semibold leading-[1.12] tracking-tight sm:text-5xl">
                  She speaks hers. You read yours.
                </h2>
                <p className="mt-6 max-w-lg text-lg leading-8 text-ink-soft">
                  Amma leaves word in Telugu, or in any of ten Indian
                  languages. You read it in English, your cousin in Hindi, an
                  aunt in Tamil, each beside her own words in her own script.
                  Every person picks a language once, and the family stays one
                  conversation.
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ink-faint">
                  The operator listens in. Pick one to try her dial.
                </p>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {OPERATOR_LANGUAGES.map((language) => (
                    <li key={language.code}>
                      <Link
                        href={`/${language.code.slice(0, 2)}/call/amma`}
                        lang={language.tag}
                        title={language.name}
                        className="inline-block rounded-full bg-leaf-tint px-4 py-2 font-display text-lg font-medium !leading-normal text-leaf transition-transform duration-200 hover:-translate-y-0.5"
                      >
                        {language.nativeName}
                      </Link>
                    </li>
                  ))}
                </ul>
                <p className="mt-6 text-xs font-semibold uppercase tracking-[0.18em] text-ink-faint">
                  The family page reads in
                </p>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {UI_LANGS.map((code) => (
                    <li key={code}>
                      <Link
                        href={`/${code}/family`}
                        lang={code}
                        className="inline-block rounded-full bg-marigold-tint px-4 py-2 font-display text-lg font-medium !leading-normal text-marigold-deep transition-transform duration-200 hover:-translate-y-0.5"
                      >
                        {languageInfo(code).nativeName}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Then and now */}
        <section className="bg-paper-deep">
          <div className="mx-auto grid w-full max-w-6xl items-center gap-12 px-5 py-20 sm:px-8 lg:grid-cols-2 lg:py-24">
            <div className="reveal">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-marigold-deep">
                Then and now
              </p>
              <h2 className="mt-4 font-display text-4xl font-semibold leading-[1.12] tracking-tight sm:text-5xl">
                In 1975 you booked the call and waited for hours.
              </h2>
              <p className="mt-6 max-w-lg text-lg leading-8 text-ink-soft">
                You gave the operator a town and a number, and sat by the phone
                until she rang back to say the line was through. The whole
                house gathered for those calls. The wait was the proof that the
                call mattered.
              </p>
              <p className="mt-4 max-w-lg text-lg leading-8 text-ink-soft">
                Calling is free now, and somehow we call less. Maa Calling puts a
                little of that ceremony back: someone asks for you by name, and
                a time is kept.
              </p>
            </div>

            <div className="reveal relative mx-auto w-full max-w-md">
              <div className="slip-edge h-3 bg-card" aria-hidden="true" />
              <div className="grain bg-card px-7 pb-8 pt-5 shadow-card">
                <div className="flex items-center justify-between border-b-2 border-dashed border-line pb-4">
                  <div>
                    <p className="text-[0.7rem] font-bold uppercase tracking-[0.24em] text-ink-faint">
                      Maa Calling booking slip
                    </p>
                    <p className="mt-1 font-display text-2xl font-semibold">
                      No. 2026
                    </p>
                  </div>
                  <DialMark
                    size={46}
                    className="text-kumkum"
                    holeColor="var(--color-card)"
                  />
                </div>
                <dl className="mt-5 grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 text-[0.95rem]">
                  {[
                    ["From", "Guntur"],
                    ["To", "Hyderabad"],
                    ["Booked by", "Amma"],
                    ["Language", "Telugu"],
                    ["Wait", "None"],
                    ["Charge", "One evening of your time"],
                  ].map(([label, value]) => (
                    <div key={label} className="contents">
                      <dt className="text-xs font-semibold uppercase tracking-[0.16em] text-ink-faint">
                        {label}
                      </dt>
                      <dd className="border-b border-dotted border-line pb-1 font-display text-lg">
                        {value}
                      </dd>
                    </div>
                  ))}
                </dl>
                <p className="mt-6 -rotate-2 text-right font-display text-xl italic text-kumkum">
                  Line through.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Promises */}
        <section className="mx-auto w-full max-w-6xl px-5 py-20 sm:px-8 lg:py-28">
          <p className="reveal text-xs font-semibold uppercase tracking-[0.22em] text-marigold-deep">
            What it will and will not do
          </p>
          <h2 className="reveal mt-4 max-w-2xl font-display text-4xl font-semibold leading-[1.12] tracking-tight sm:text-5xl">
            The AI&apos;s job is to get off the line.
          </h2>
          <div className="mt-12 grid gap-8 md:grid-cols-3">
            {promises.map((promise) => (
              <div key={promise.title} className="reveal">
                <span className="flex size-12 items-center justify-center rounded-2xl bg-leaf-tint text-leaf">
                  <promise.icon size={24} />
                </span>
                <h3 className="mt-5 font-display text-2xl font-semibold tracking-tight">
                  {promise.title}
                </h3>
                <p className="mt-3 leading-7 text-ink-soft">{promise.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Radio */}
        <section className="mx-auto grid w-full max-w-6xl items-center gap-12 px-5 pb-20 sm:px-8 lg:grid-cols-2 lg:pb-28">
          <div className="reveal order-2 lg:order-1">
            <RadioCard bulletin={family.bulletin} lang="en" />
          </div>
          <div className="reveal order-1 lg:order-2">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-marigold-deep">
              Every Sunday
            </p>
            <h2 className="mt-4 font-display text-4xl font-semibold leading-[1.12] tracking-tight sm:text-5xl">
              The family has its own radio station.
            </h2>
            <p className="mt-6 max-w-lg text-lg leading-8 text-ink-soft">
              Who wrote their exams, who went to the temple, who is coming home
              for Sankranti. Ninety seconds of news that matters to exactly one
              family, read with feeling, in Telugu for Ammamma and in English
              for the cousins abroad.
            </p>
            <ButtonLink href="/en/radio" variant="solid" size="lg" className="mt-8">
              <RadioIcon size={20} />
              Tune in
            </ButtonLink>
          </div>
        </section>

        {/* Close */}
        <section className="px-5 pb-20 sm:px-8 lg:pb-28">
          <div className="reveal grain muggu mx-auto w-full max-w-6xl rounded-[2.5rem] border border-line bg-marigold-tint px-6 py-16 text-center sm:py-20">
            <p lang="hi" className="font-display text-3xl font-semibold text-leaf">
              घर फ़ोन कर लेना।
            </p>
            <h2 className="mx-auto mt-3 max-w-2xl font-display text-5xl font-semibold leading-[1.08] tracking-tight sm:text-6xl">
              Call home.
            </h2>
            <p className="mx-auto mt-5 max-w-md text-lg leading-8 text-ink-soft">
              She has been meaning to ask how you are.
            </p>
            <ButtonLink href="/en/family" variant="call" size="xl" className="mt-9">
              <PhoneIcon size={22} />
              Open the family page
            </ButtonLink>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
