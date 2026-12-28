import { Postmark } from "@/components/brand/Postmark";
import { ClockIcon, HeadsetIcon } from "@/components/ui/Icons";
import { VoiceNote } from "@/components/voice/VoiceNote";
import { nameIn, ownLang, ownScriptName } from "@/lib/domain/display";
import type { Member, Word } from "@/lib/domain/types";
import { getStrings, isUiLang, speechInfo, type UiLang } from "@/lib/i18n";
import { Avatar } from "./Avatar";
import { CallCardActions } from "./CallCardActions";

/** Named on a card when the second reader, not Sarvam 105B, read her message. */
const BACKUP_READER = "Gemma 4 on Token Factory";

/**
 * The call card: one message from home, laid out like a letter.
 * The voice comes first, then the words as they were spoken, then the same
 * in the reader's language, then what to ask about, then the one red button.
 */
export function CallCard({
  word,
  from,
  you,
  lang,
  interactive = true,
  fresh = false,
  sample = true,
  promised,
  className = "",
}: {
  /** The time already promised to her, worded for the reader, when there is one. */
  promised?: string;
  word: Word;
  from: Member;
  you: Member;
  /** The language this reader reads in. */
  lang: UiLang;
  /** Set false where the card is only a picture, as in the landing hero. */
  interactive?: boolean;
  /** It has only just arrived: drop in like a letter and stamp the postmark. */
  fresh?: boolean;
  /** False for a real family, whose words about the call must not say "sample". */
  sample?: boolean;
  className?: string;
}) {
  const t = getStrings(lang);
  const name = nameIn(from, lang);
  const ownName = ownScriptName(from, lang);
  // A word that came through the dial knows the language it was spoken in.
  const spokenIn = word.spokenLang ?? ownLang(from);
  // A reading is shown under her words when it is in another language, and
  // after a talk with the operator, where it is her message put together.
  const needsTranslation =
    spokenIn !== lang || (word.via === "operator" && word.translation[lang] !== word.original);
  const percent = Math.round(word.urgency.probability * 100);

  return (
    <article
      className={`grain relative overflow-hidden rounded-card border border-line bg-card p-6 shadow-card sm:p-8 ${fresh ? "letter-arrive" : ""} ${className}`}
    >
      <Postmark
        place={word.postmark.place}
        date={word.postmark.date}
        size={84}
        className="postmark pointer-events-none absolute -right-3 -top-1 rotate-[10deg] text-kumkum/45"
      />

      <header className="flex items-center gap-4 pr-24">
        <Avatar member={from} size="lg" label={name} />
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold uppercase tracking-[0.18em] text-marigold-deep">
            <span>{t.card.eyebrow}</span>
            {fresh ? (
              <span className="whitespace-nowrap rounded-full bg-marigold px-2 py-0.5 tracking-normal text-ink normal-case">
                {t.card.justIn}
              </span>
            ) : null}
            {word.via === "operator" ? (
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-leaf-tint px-2 py-0.5 tracking-normal text-leaf normal-case">
                <HeadsetIcon size={13} />
                {t.card.viaOperator(t.card.talkLength(Math.floor(word.durationSec / 60), word.durationSec % 60))}
              </span>
            ) : null}
          </p>
          <h3 className="mt-0.5 font-display text-2xl font-semibold leading-tight tracking-tight">
            {name}
            {ownName ? (
              <span lang={ownLang(from)} className="text-ink-faint">
                {" "}
                {ownName}
              </span>
            ) : null}
          </h3>
          <p className="mt-0.5 text-sm text-ink-faint">
            {t.common.from(word.received[lang], from.place[lang])}
          </p>
        </div>
      </header>

      {/* A talk with the operator may arrive without her sound. Then no player is shown: an empty one would pretend. */}
      <div className={`mt-6 rounded-2xl bg-paper-deep/60 px-4 py-3.5 ${word.via === "operator" && !word.audioUrl ? "hidden" : ""}`}>
        <VoiceNote
          seed={word.waveSeed}
          durationSec={word.durationSec}
          src={word.audioUrl}
          playLabel={t.card.play(name)}
          pauseLabel={t.card.pause(name)}
        />
      </div>

      <blockquote className="mt-6">
        <p
          lang={speechInfo(spokenIn).tag}
          className="font-display text-[1.35rem] font-medium leading-[1.75] text-ink"
        >
          {word.original}
        </p>
        {needsTranslation ? (
          <p
            key={lang}
            className="mt-4 animate-rise border-l-[3px] border-marigold/70 pl-4 font-display text-lg italic leading-8 text-ink-soft"
          >
            {word.translation[lang]}
          </p>
        ) : null}
      </blockquote>

      <section className="mt-7" aria-label={t.card.askTitle}>
        <h4 className="text-xs font-semibold uppercase tracking-[0.18em] text-ink-faint">
          {t.card.askTitle}
        </h4>
        <ul className="mt-3 grid gap-2.5">
          {word.askAbout.map((item, index) => (
            <li
              key={item.text.en}
              className="flex items-start gap-3 rounded-xl border border-line/80 bg-paper/50 px-4 py-3"
            >
              <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-marigold-tint text-xs font-bold text-marigold-deep">
                {index + 1}
              </span>
              {/* On a phone the mark sits under the line, so it never squeezes it. */}
              <span className="flex min-w-0 flex-1 flex-col items-start gap-1.5 sm:flex-row sm:gap-3">
                <span className="min-w-0 leading-6 sm:flex-1">{item.text[lang]}</span>
                {item.from === "earlier call" ? (
                  <span className="shrink-0 rounded-full bg-leaf-tint px-2.5 py-0.5 text-xs font-medium text-leaf">
                    {t.card.remembered}
                  </span>
                ) : null}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {word.bestTime ? (
        <p className="mt-5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[0.95rem]">
          <ClockIcon size={18} className="text-marigold-deep" />
          <span className="text-ink-soft">{t.card.freeAt}</span>
          <strong className="font-semibold">{word.bestTime[lang]}</strong>
          {spokenIn !== lang && isUiLang(spokenIn) ? (
            <span lang={spokenIn} className="text-ink-faint">
              {word.bestTime[spokenIn]}
            </span>
          ) : null}
        </p>
      ) : null}

      {interactive ? (
        <CallCardActions word={word} from={from} you={you} lang={lang} sample={sample} promised={promised} />
      ) : null}

      <footer className="mt-6 flex flex-wrap items-center gap-2 border-t border-dashed border-line pt-4 text-xs text-ink-faint">
        {word.spokenLang ? (
          <span className="rounded-full bg-marigold-tint px-2.5 py-1 font-medium text-marigold-deep">
            {t.card.spokenIn(t.languages[word.spokenLang])}
          </span>
        ) : null}
        <span className="rounded-full bg-paper-deep px-2.5 py-1 font-medium">
          {t.card.mood}: {word.mood[lang]}
        </span>
        <span
          className="rounded-full bg-leaf-tint px-2.5 py-1 font-medium text-leaf"
          title={t.card.urgentHelp}
        >
          {t.card.urgent}: {percent}%
        </span>
        <span className="ml-auto">
          {(word.via === "operator" ? t.card.creditOperator : t.card.credit).replace(
            "105B",
            word.readBy === "backup" ? BACKUP_READER : "105B",
          )}
        </span>
      </footer>
    </article>
  );
}
