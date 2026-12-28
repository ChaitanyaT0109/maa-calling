import Link from "next/link";
import type { CSSProperties } from "react";
import { DialMark } from "@/components/brand/DialMark";
import { RadioCard } from "@/components/family/RadioCard";
import { TrunkLine } from "@/components/home/TrunkLine";
import { Walkthrough } from "@/components/home/Walkthrough";
import { Opening } from "@/components/motion/Opening";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SetUpDoor } from "@/components/home/SetUpDoor";
import { SiteHeader } from "@/components/site/SiteHeader";
import { ButtonLink } from "@/components/ui/Button";
import {
  CameraIcon,
  ClockIcon,
  HeadsetIcon,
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
    body: "Amma presses one dial and talks, in any of ten Indian languages. Nothing to learn, nothing to type.",
    made: "Saaras",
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
    body: "Type it or just say it, the way you talk. She hears it read aloud in her own language.",
    made: "Dictate, Mayura, Bulbul",
  },
  {
    icon: RadioIcon,
    title: "Sunday, the family radio",
    body: "Ninety seconds of the week's family news, performed aloud for everyone, in each listener's language.",
    made: "Bulbul",
  },
];

/** Things a visitor can try. Each opens the real screen in the sample family. */
const tries = [
  {
    icon: PhoneIcon,
    title: "The whole loop",
    body: "She speaks, you read, you answer, she hears. A guide walks you through it in a minute.",
    made: "Saaras, 105B, Prism, Mayura, Bulbul",
    href: "/en/call/amma?tour=1",
    tint: "bg-kumkum-tint text-kumkum-deep",
  },
  {
    icon: HeadsetIcon,
    title: "Talk to the operator",
    body: "She asks who it is for and when they should call. She has ten minutes a day in all, so she may be resting.",
    made: "Voice Agents",
    href: "/en/call/amma#operator",
    tint: "bg-leaf-tint text-leaf",
  },
  {
    icon: CameraIcon,
    title: "Show a paper",
    body: "A bill she cannot read is read and explained to her in her language. A sample bill is ready if you have none.",
    made: "Document AI",
    href: "/en/call/amma#paper",
    tint: "bg-marigold-tint text-marigold-deep",
  },
  {
    icon: ShieldIcon,
    title: "Try to ask her for an OTP",
    body: "Send it and see. Word that asks her for a code or for money is never read to her, and you are told why.",
    made: "Rules first, then Prism",
    href: "/en/family#try-otp",
    tint: "bg-kumkum-tint text-kumkum-deep",
  },
  {
    icon: ClockIcon,
    title: "Promise a call",
    body: "Say when you will call. The promise becomes a booking slip, stamped when you keep it.",
    made: "A rule, no model",
    href: "/en/family#promise",
    tint: "bg-paper-deep text-ink",
  },
];

/** The nine Sarvam products the code really calls, and the one job each has. */
const products = [
  { name: "Saaras", job: "Hears her", body: "Her spoken message in any of ten Indian languages, written down as she said it." },
  { name: "Sarvam 105B", job: "Reads her words", body: "One reading makes the card: her message in five languages, what to ask her, when to call, what she needs." },
  { name: "Sarvam Prism", job: "Weighs", body: "How urgent she sounds, and whether word sent to her is asking for money or a code." },
  { name: "Mayura", job: "Carries your reply across", body: "Your reply, put into her everyday language." },
  { name: "Bulbul", job: "Speaks to her", body: "Reads your reply, her papers and the Sunday bulletin aloud in a voice of her language." },
  { name: "Dictate", job: "Tidies what you say", body: "A spoken reply becomes clean text before it is translated." },
  { name: "Document AI", job: "Reads her papers", body: "The photo of a bill or a notice, read off the page so it can be explained to her." },
  { name: "Voice Agents", job: "Is the operator", body: "A short talk on her page: who is it for, and when should they call?" },
  { name: "Token Factory", job: "Stands in", body: "When Sarvam 105B's reading cannot be used, an open model reads her message, so her word is not lost." },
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
    body: "The models listen and translate. Code checks every call time, and acts on fixed thresholds when something sounds urgent.",
  },
  {
    icon: ShieldIcon,
    title: "It will never ask for an OTP",
    body: "No OTP, PIN, bank detail or money, ever, and her screen says so. No voice cloning: the only voice her family hears is her own. What she says stays on a private line that only her family can open.",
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
                An AI operator with one job: get you to call your mother.
              </h1>
              <p
                className="mt-6 max-w-xl animate-rise text-lg leading-8 text-ink-soft"
                style={after(160)}
              >
                She presses one dial and speaks in her own language. You get
                her voice, her words, what to ask her, and one red button to
                call. Then the operator gets off the line.
              </p>
              <div
                className="mt-9 flex animate-rise flex-col gap-3 sm:flex-row sm:flex-wrap"
                style={after(240)}
              >
                <ButtonLink
                  href="/en/call/amma?tour=1"
                  variant="call"
                  size="xl"
                  className="whitespace-nowrap"
                >
                  <PhoneIcon size={22} />
                  Try the sample family, 1 minute
                </ButtonLink>
                <SetUpDoor />
              </div>

              {/* The one idea, drawn: her door, your window, and the line between them. */}
              <div className="mt-12 max-w-lg animate-rise" style={after(320)}>
                <TrunkLine from={amma.place.en} to={family.you.place.en} />
              </div>
            </div>

            {/* The whole loop, playing by itself: nobody has to click to understand it. */}
            <div className="relative animate-rise lg:pt-6" style={after(200)}>
              <Walkthrough />
            </div>
          </div>
        </section>

        {/* Things to try */}
        <section id="try" className="mx-auto w-full max-w-6xl scroll-mt-24 px-5 pb-20 sm:px-8 lg:pb-28">
          <p className="reveal text-xs font-semibold uppercase tracking-[0.22em] text-marigold-deep">
            Try each thing
          </p>
          <h2 className="reveal mt-4 max-w-3xl font-display text-4xl font-semibold leading-[1.12] tracking-tight sm:text-5xl">
            Five things to try, a minute or less each.
          </h2>
          <p className="reveal mt-5 max-w-2xl text-lg leading-8 text-ink-soft">
            Each one opens the real screen, in a made-up family that is yours
            alone while you look.
          </p>
          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
            {tries.map((item, index) => (
              <li
                key={item.title}
                className={`reveal ${index < 2 ? "lg:col-span-3" : "lg:col-span-2"}`}
              >
                <Link
                  href={item.href}
                  className="group grain flex h-full flex-col rounded-card border border-line bg-card p-6 shadow-card transition-transform duration-300 hover:-translate-y-1"
                >
                  <span className="flex items-center gap-3">
                    <span className={`flex size-11 shrink-0 items-center justify-center rounded-2xl ${item.tint}`}>
                      <item.icon size={22} />
                    </span>
                    <span className="font-display text-xl font-semibold tracking-tight">
                      {item.title}
                    </span>
                  </span>
                  <span className="mt-4 block flex-1 leading-7 text-ink-soft">{item.body}</span>
                  <span className="mt-5 flex items-center justify-between gap-3">
                    <span className="text-xs font-semibold uppercase tracking-[0.16em] text-ink-faint">
                      {item.made}
                    </span>
                    <span className="whitespace-nowrap text-sm font-semibold text-kumkum-deep underline-offset-4 group-hover:underline">
                      Try it
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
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
            One dial. Four small things.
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

        {/* Built with Sarvam */}
        <section id="sarvam" className="grain scroll-mt-24 bg-leaf text-paper">
          <div className="mx-auto w-full max-w-6xl px-5 py-20 sm:px-8 lg:py-24">
            <p className="reveal text-xs font-semibold uppercase tracking-[0.22em] text-marigold">
              Built with Sarvam
            </p>
            <h2 className="reveal mt-4 max-w-3xl font-display text-4xl font-semibold leading-[1.12] tracking-tight sm:text-5xl">
              Nine Sarvam products. One job each.
            </h2>
            <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {products.map((product) => (
                <li
                  key={product.name}
                  className="reveal rounded-card border border-paper/20 bg-paper/[0.07] p-5"
                >
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-marigold">
                    {product.name}
                  </p>
                  <p className="mt-2 font-display text-2xl font-semibold tracking-tight">
                    {product.job}
                  </p>
                  <p className="mt-2 leading-7 text-paper/85">{product.body}</p>
                </li>
              ))}
            </ul>
            <p className="reveal mt-10 max-w-3xl text-lg leading-8 text-paper/90">
              The models listen, read and speak. Rules in code make every
              decision that could go wrong: when to raise an alarm, what is
              never read to her, and how long the operator may talk.
            </p>
          </div>
        </section>

        {/* Languages */}
        <div aria-hidden="true" className="h-20 lg:h-28" />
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
