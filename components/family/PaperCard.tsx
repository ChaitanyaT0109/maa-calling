import { Avatar } from "@/components/family/Avatar";
import { CallCardActions } from "@/components/family/CallCardActions";
import { ShieldIcon, SpeakerIcon } from "@/components/ui/Icons";
import { VoiceNote } from "@/components/voice/VoiceNote";
import { nameIn } from "@/lib/domain/display";
import type { Member, Word } from "@/lib/domain/types";
import { getStrings, scriptTag, type UiLang } from "@/lib/i18n";

/**
 * A paper she photographed, as her family sees it: the photo itself, what
 * the paper is and what it asks, the very words that were read to her, and
 * the same two buttons as any word from home. When the paper presses her to
 * pay or to share a code, that comes first, in red.
 */
export function PaperCard({
  word,
  from,
  you,
  lang,
  fresh = false,
  sample = true,
  promised,
}: {
  word: Word;
  from: Member;
  you: Member;
  lang: UiLang;
  fresh?: boolean;
  sample?: boolean;
  promised?: string;
}) {
  const paper = word.paper;
  if (!paper) return null;
  const t = getStrings(lang);
  const name = nameIn(from, lang);
  const photo = `/api/papers/${encodeURIComponent(word.id)}/image`;

  return (
    <article className={`grain relative overflow-hidden rounded-card border border-line bg-card p-6 shadow-card sm:p-8 ${fresh ? "letter-arrive" : ""}`}>
      <header className="flex items-center gap-4">
        <Avatar member={from} size="lg" label={name} />
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold uppercase tracking-[0.18em] text-marigold-deep">
            <span>{t.paper.eyebrow}</span>
            {fresh ? (
              <span className="whitespace-nowrap rounded-full bg-marigold px-2 py-0.5 tracking-normal text-ink normal-case">{t.card.justIn}</span>
            ) : null}
          </p>
          <h3 className="mt-0.5 font-display text-2xl font-semibold leading-tight tracking-tight">
            {t.paper.title(name)}
          </h3>
          <p className="mt-0.5 text-sm text-ink-faint">{t.common.from(word.received[lang], from.place[lang])}</p>
        </div>
      </header>

      {paper.warn ? (
        <div role="alert" className="mt-6 rounded-2xl border border-kumkum/25 bg-kumkum-tint/70 p-4">
          <p className="flex items-center gap-2 font-semibold text-kumkum-deep">
            <ShieldIcon size={20} className="shrink-0" />
            {t.paper.warnTitle}
          </p>
          <p className="mt-2 leading-7 text-ink">{t.paper.warnBody(name)}</p>
          <p className="mt-2 text-xs leading-5 text-ink-faint">{t.paper.markedBy[paper.warn]}</p>
        </div>
      ) : null}

      <div className="mt-6 grid gap-5 sm:grid-cols-[8.5rem_minmax(0,1fr)]">
        <a href={photo} target="_blank" rel="noreferrer" className="group block w-32 sm:w-auto">
          {/* The photo lives behind a route that checks who is asking, so the image optimiser is not used. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={photo}
            alt={t.paper.photoAlt(name)}
            loading="lazy"
            className="aspect-[3/4] w-full -rotate-1 rounded-lg border border-line bg-paper-deep object-cover shadow-card transition-transform duration-300 group-hover:rotate-0"
          />
          <span className="mt-2 block text-center text-sm font-semibold text-kumkum-deep underline-offset-4 group-hover:underline">{t.paper.open}</span>
        </a>
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-ink-faint">{t.paper.kinds[paper.kind]}</p>
          <p className="mt-1 font-display text-2xl font-semibold leading-snug">{paper.title[lang]}</p>
          <p className="mt-2 text-lg leading-8 text-ink-soft">{word.translation[lang]}</p>
          <div className="mt-4 rounded-2xl bg-paper-deep/60 px-4 py-3.5">
            <p className="flex items-center gap-2 text-sm font-semibold text-ink-soft">
              <SpeakerIcon size={18} className="shrink-0" />
              {t.paper.toldIn(name, t.languages[paper.toldLang])}
            </p>
            <p lang={scriptTag(paper.told)} className="mt-1.5 font-display text-lg leading-8">
              {paper.told}
            </p>
            {word.audioUrl ? (
              <div className="mt-3">
                <VoiceNote seed={word.waveSeed} durationSec={word.durationSec} src={word.audioUrl} playLabel={t.card.play(name)} pauseLabel={t.card.pause(name)} />
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <CallCardActions word={word} from={from} you={you} lang={lang} sample={sample} promised={promised} />

      <footer className="mt-6 border-t border-dashed border-line pt-4 text-xs leading-5 text-ink-faint">
        <p>{t.paper.about}</p>
        <p className="mt-1">{t.paper.credit}</p>
      </footer>
    </article>
  );
}
