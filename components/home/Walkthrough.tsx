import type { CSSProperties, ReactNode } from "react";
import { DialMark } from "@/components/brand/DialMark";
import { LetterIcon, MicIcon, PlayIcon } from "@/components/ui/Icons";

/** When a scene, or something inside it, starts in the 16 second loop. */
const at = (seconds: number) => ({ "--wt": `${seconds}s` }) as CSSProperties;

const BEATS = [
  { title: "She speaks", line: "One dial, in her own language" },
  { title: "The card arrives", line: "Her voice, her words, what to ask" },
  { title: "You reply", line: "Type it, or just say it" },
  { title: "She hears it", line: "Read aloud to her, in her language" },
];

/**
 * The whole product in sixteen seconds, with no clicks: she speaks, her card
 * arrives, you reply, she hears it. Four scenes play on a loop inside a
 * phone frame, each with one tap, and the list beside it lights up in step.
 *
 * It is all CSS (see "walkthrough" in globals.css), so it costs nothing to
 * load and nothing to run. The phone is hidden from screen readers; the list
 * says the same thing in words. With motion turned off it rests on scene two.
 */
export function Walkthrough() {
  return (
    <div className="flex flex-col items-center gap-7 sm:flex-row sm:items-center sm:justify-center lg:justify-end">
      <div
        aria-hidden="true"
        className="relative h-[26rem] w-[16.5rem] shrink-0 overflow-hidden rounded-[2.4rem] border-[7px] border-ink bg-paper shadow-lift"
      >
        {/* Scene 2 sits underneath and never fades: it is the still frame. */}
        <div className="absolute inset-0 bg-paper px-4 pt-7">
          <p className="font-display text-lg font-semibold tracking-tight">Good afternoon, Karthik.</p>
          <div
            className="wt-drop mt-4 rounded-2xl border border-line bg-card p-3.5 shadow-card"
            style={at(4)}
          >
            <p className="text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-marigold-deep">
              Word from home
              <span className="ml-1.5 rounded-full bg-marigold px-1.5 py-0.5 normal-case tracking-normal text-ink">
                Just arrived
              </span>
            </p>
            <p lang="te" className="mt-2 font-display text-[0.95rem] font-medium !leading-[1.65]">
              నాన్నా, ఆదివారం సాయంత్రం 6 గంటలకు ఫోన్ చెయ్యి.
            </p>
            <p className="mt-2 border-l-[3px] border-marigold/70 pl-2.5 font-display text-sm italic leading-6 text-ink-soft">
              Nanna, call me on Sunday evening at 6.
            </p>
            <p className="mt-3 rounded-full bg-kumkum py-2 text-center text-sm font-semibold text-paper">
              Call Amma
            </p>
            <p className="mt-2 rounded-full border-[1.5px] border-ink/15 py-1.5 text-center text-sm font-semibold">
              Send word back
            </p>
          </div>
          <Tap className="left-[6.8rem] top-[19.1rem]" start={4} />
        </div>

        {/* Scene 1: her dial. */}
        <Scene start={0}>
          <p className="pt-9 text-center font-display text-base text-ink-soft">Namaste, Amma</p>
          <div className="relative mx-auto mt-5 size-36">
            <DialMark size={144} className="absolute inset-0 text-kumkum" />
            <DialMark size={144} className="wt-on absolute inset-0 text-leaf" />
          </div>
          <div className="relative mt-6 h-24 text-center">
            <p className="wt-off absolute inset-x-0 top-0 font-display text-xl font-semibold">
              Talk to the operator
            </p>
            <div className="wt-on absolute inset-x-0 top-0">
              <p className="font-display text-xl font-semibold text-leaf">Go ahead, I am listening</p>
              <Bars className="mt-3" />
            </div>
          </div>
          <Tap className="left-[6.8rem] top-[8.2rem]" start={-1.4} />
        </Scene>

        {/* Scene 3: the reply. */}
        <Scene start={8} className="px-4">
          <p className="pt-12 font-display text-lg font-semibold tracking-tight">What should Amma hear?</p>
          <div className="mt-3 h-24 rounded-2xl border-[1.5px] border-line bg-paper-deep/60 p-3 font-display text-[0.95rem]">
            <span
              className="wt-type inline-block overflow-hidden whitespace-nowrap align-bottom"
              style={at(8)}
            >
              Amma, exams went well.
            </span>
          </div>
          <div className="mt-3 flex items-center justify-between">
            <p className="flex items-center gap-1.5 rounded-full border-[1.5px] border-ink/15 px-3 py-1.5 text-sm font-semibold">
              <MicIcon size={15} className="text-marigold-deep" />
              Speak it
            </p>
            <p className="flex items-center gap-1.5 rounded-full bg-ink px-3.5 py-1.5 text-sm font-semibold text-paper">
              <LetterIcon size={15} />
              Send home
            </p>
          </div>
          <Tap className="left-[10.6rem] top-[12.6rem]" start={8} />
        </Scene>

        {/* Scene 4: her screen again. */}
        <Scene start={12} className="px-4">
          <p lang="te" className="pt-8 text-center font-display text-base text-ink-soft">
            నమస్కారం, అమ్మ
          </p>
          <div className="wt-drop mt-4 rounded-2xl border border-line bg-card p-3.5 shadow-card" style={at(12)}>
            <p lang="te" className="flex items-center gap-1.5 text-sm font-semibold text-marigold-deep">
              <LetterIcon size={16} />
              మీ వాళ్ల నుంచి మాట వచ్చింది
            </p>
            <p lang="te" className="mt-2 font-display text-lg font-medium !leading-[1.6]">
              అమ్మా, పరీక్షలు బాగా జరిగాయి.
            </p>
            <p
              lang="te"
              className="mt-3 flex items-center justify-center gap-2 rounded-full bg-leaf py-2.5 text-base font-semibold text-paper"
            >
              <PlayIcon size={16} />
              వినండి
            </p>
            <div className="wt-on mt-3" style={at(11.8)}>
              <Bars />
            </div>
          </div>
          <Tap className="left-[6.8rem] top-[14.6rem]" start={10.6} />
        </Scene>
      </div>

      <ol className="grid w-full max-w-xs grid-cols-1 gap-1.5 sm:w-56">
        {BEATS.map((beat, index) => (
          <li
            key={beat.title}
            className="wt-step flex items-start gap-3 rounded-2xl px-3 py-2.5"
            style={at(index * 4)}
          >
            <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full border-[1.5px] border-ink/20 bg-card text-sm font-semibold">
              {index + 1}
            </span>
            <span className="min-w-0">
              <span className="block font-display text-lg font-semibold leading-6">{beat.title}</span>
              <span className="mt-0.5 block text-sm leading-5 text-ink-soft">{beat.line}</span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Scene({
  start,
  className = "",
  children,
}: {
  start: number;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={`wt-scene ${className}`} style={at(start)}>
      {children}
    </div>
  );
}

/** Where a finger lands. */
function Tap({ className, start }: { className: string; start: number }) {
  return (
    <span
      className={`wt-tap absolute size-8 rounded-full border-2 border-marigold-deep/60 bg-marigold/70 ${className}`}
      style={at(start)}
    />
  );
}

/** A voice, drawn. */
function Bars({ className = "" }: { className?: string }) {
  return (
    <span className={`flex h-6 items-center justify-center gap-1 ${className}`}>
      {[0, 0.2, 0.4, 0.1, 0.3, 0.5, 0.2].map((delay, index) => (
        <span
          key={index}
          className="wt-bar block h-5 w-1 rounded-full bg-leaf-soft"
          style={{ animationDelay: `${delay}s` }}
        />
      ))}
    </span>
  );
}
