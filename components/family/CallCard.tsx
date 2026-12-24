import { Postmark } from "@/components/brand/Postmark";
import { ClockIcon } from "@/components/ui/Icons";
import { VoiceNote } from "@/components/voice/VoiceNote";
import type { Member, Word } from "@/lib/domain/types";
import { Avatar } from "./Avatar";
import { CallCardActions } from "./CallCardActions";

/**
 * The call card: one message from home, laid out like a letter.
 * Her voice comes first, then her words in her own script, then the
 * translation, then what to ask her, then the one red button.
 */
export function CallCard({
  word,
  from,
  you,
  interactive = true,
  className = "",
}: {
  word: Word;
  from: Member;
  you: Member;
  /** Set false where the card is only a picture, as in the landing hero. */
  interactive?: boolean;
  className?: string;
}) {
  const percent = Math.round(word.urgency.probability * 100);
  return (
    <article
      className={`grain relative overflow-hidden rounded-card border border-line bg-card p-6 shadow-card sm:p-8 ${className}`}
    >
      <Postmark
        place={word.postmark.place}
        date={word.postmark.date}
        size={84}
        className="pointer-events-none absolute -right-3 -top-1 rotate-[10deg] text-kumkum/45"
      />

      <header className="flex items-center gap-4 pr-24">
        <Avatar member={from} size="lg" />
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-marigold-deep">
            Word from home
          </p>
          <h3 className="mt-0.5 font-display text-2xl font-semibold leading-tight tracking-tight">
            {from.name}{" "}
            <span lang="te" className="text-ink-faint">
              {from.nativeName}
            </span>
          </h3>
          <p className="mt-0.5 text-sm text-ink-faint">
            {word.receivedLabel} from {from.place}
          </p>
        </div>
      </header>

      <div className="mt-6 rounded-2xl bg-paper-deep/60 px-4 py-3.5">
        <VoiceNote
          seed={word.waveSeed}
          durationSec={word.durationSec}
          label={`${from.name}'s message`}
        />
      </div>

      <blockquote className="mt-6">
        <p
          lang="te"
          className="font-display text-[1.35rem] font-medium leading-[1.75] text-ink"
        >
          {word.original}
        </p>
        <p className="mt-4 border-l-[3px] border-marigold/70 pl-4 font-display text-lg italic leading-8 text-ink-soft">
          {word.translation}
        </p>
      </blockquote>

      <section className="mt-7" aria-label="Things to ask about">
        <h4 className="text-xs font-semibold uppercase tracking-[0.18em] text-ink-faint">
          When you call, ask her about
        </h4>
        <ul className="mt-3 grid gap-2.5">
          {word.askAbout.map((item, index) => (
            <li
              key={item.text}
              className="flex items-start gap-3 rounded-xl border border-line/80 bg-paper/50 px-4 py-3"
            >
              <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-marigold-tint text-xs font-bold text-marigold-deep">
                {index + 1}
              </span>
              <span className="min-w-0 flex-1 leading-6">{item.text}</span>
              {item.from === "earlier call" ? (
                <span className="shrink-0 rounded-full bg-leaf-tint px-2.5 py-0.5 text-xs font-medium text-leaf">
                  remembered
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      </section>

      {word.bestTime ? (
        <p className="mt-5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[0.95rem]">
          <ClockIcon size={18} className="text-marigold-deep" />
          <span className="text-ink-soft">She is free</span>
          <strong className="font-semibold">{word.bestTime.label}</strong>
          <span lang="te" className="text-ink-faint">
            {word.bestTime.native}
          </span>
        </p>
      ) : null}

      {interactive ? (
        <CallCardActions word={word} from={from} you={you} />
      ) : null}

      <footer className="mt-6 flex flex-wrap items-center gap-2 border-t border-dashed border-line pt-4 text-xs text-ink-faint">
        <span className="rounded-full bg-paper-deep px-2.5 py-1 font-medium">
          Mood: {word.mood}
        </span>
        <span
          className="rounded-full bg-leaf-tint px-2.5 py-1 font-medium text-leaf"
          title="Probability from Sarvam Prism that the family should act right now. Rules alert you at 70% and above."
        >
          Urgent: {percent}%
        </span>
        <span className="ml-auto">Heard by Saaras, read by 105B</span>
      </footer>
    </article>
  );
}
