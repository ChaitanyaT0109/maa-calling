"use client";

import { useEffect, useRef, useState } from "react";
import { PauseIcon, PlayIcon } from "@/components/ui/Icons";
import type { Bulletin } from "@/lib/domain/types";
import {
  UI_LANGS,
  getStrings,
  languageInfo,
  type UiLang,
} from "@/lib/i18n";

function clock(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(Math.round(seconds) % 60).padStart(2, "0")}`;
}

/**
 * Sunday family radio, drawn as a transistor set: a speaker grille, a tuning
 * band, one knob. While it plays, the needle moves along the band and each
 * line of the bulletin lights up as it is spoken.
 *
 * The same bulletin exists in every language the family uses. The row of
 * language buttons tunes between them, and the line being read carries on
 * in the new language.
 *
 * The reading is recorded once (scripts/bulletin.ts), one clip per line, so
 * the lines on screen stay in step with the voice without any guessing.
 */
export function RadioCard({
  bulletin,
  lang,
  showScript = false,
}: {
  bulletin: Bulletin;
  /** The reader's language: labels use it, and the bulletin starts in it. */
  lang: UiLang;
  showScript?: boolean;
}) {
  const t = getStrings(lang);
  const [playing, setPlaying] = useState(false);
  const [line, setLine] = useState(0);
  const [heardIn, setHeardIn] = useState<UiLang>(lang);
  const [within, setWithin] = useState(0);
  const player = useRef<HTMLAudioElement | null>(null);
  const total = bulletin.lines.length;
  const recorded = bulletin.voice?.[heardIn];
  const clips = recorded && recorded.length === total ? recorded : null;
  const length = clips
    ? clips.reduce((sum, clip) => sum + clip.seconds, 0)
    : bulletin.durationSec;

  /** Put the right clip in the player and start it. */
  const start = (clip: { src: string }) => {
    const audio = player.current;
    if (!audio) return;
    if (!audio.src.endsWith(clip.src)) audio.src = clip.src;
    audio.play().catch(() => setPlaying(false));
  };

  // The first press starts the voice inside the press itself, which is what
  // phones ask for; after that this keeps the player on the current line.
  useEffect(() => {
    if (!clips) return;
    if (playing) start(clips[line]);
    else player.current?.pause();
  }, [playing, line, clips]);

  // Leaving the page stops the radio.
  useEffect(() => {
    const audio = player.current;
    return () => {
      audio?.pause();
      setPlaying(false);
    };
  }, []);

  const toggle = () => {
    if (!playing && clips) start(clips[line]);
    setPlaying((value) => !value);
  };

  const lineEnded = () => {
    setWithin(0);
    if (line + 1 >= total) {
      setPlaying(false);
      setLine(0);
    } else {
      setLine(line + 1);
    }
  };

  useEffect(() => {
    if (!playing || clips) return;
    // A language with no recording steps through in silence, by line length.
    const hold = 1400 + bulletin.lines[line].text[heardIn].length * 55;
    const next = setTimeout(() => {
      if (line + 1 >= total) {
        setPlaying(false);
        setLine(0);
      } else {
        setLine(line + 1);
      }
    }, hold);
    return () => clearTimeout(next);
  }, [playing, line, total, bulletin.lines, heardIn, clips]);

  const before = clips
    ? clips.slice(0, line).reduce((sum, clip) => sum + clip.seconds, 0)
    : 0;
  const needle = clips
    ? Math.min(100, ((before + within) / length) * 100)
    : total > 1
      ? (line / (total - 1)) * 100
      : 0;

  return (
    <section className="grain overflow-hidden rounded-card bg-leaf text-paper shadow-card">
      <audio
        ref={player}
        preload="none"
        onEnded={lineEnded}
        onTimeUpdate={(event) => setWithin(event.currentTarget.currentTime)}
        className="hidden"
      />
      <div className="p-6 sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-marigold">
              {t.radio.cardEyebrow}
            </p>
            <h3
              lang={heardIn}
              key={heardIn}
              className="mt-2 animate-rise font-display text-2xl font-semibold !leading-snug tracking-tight"
            >
              {bulletin.title[heardIn]}
            </h3>
            <p className="mt-1.5 text-sm text-paper/75">
              {bulletin.week[lang]}
              <span aria-hidden="true"> · </span>
              <span className="tabular-nums">{clock(length)}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={toggle}
            aria-label={playing ? t.radio.pause : t.radio.play}
            aria-pressed={playing}
            className="relative flex size-16 shrink-0 items-center justify-center rounded-full bg-marigold text-ink transition-transform duration-200 hover:scale-105 active:scale-95"
          >
            {!playing ? (
              <span
                aria-hidden="true"
                className="absolute inset-0 animate-ring rounded-full bg-marigold"
              />
            ) : null}
            <span className="relative">
              {playing ? <PauseIcon size={26} /> : <PlayIcon size={26} />}
            </span>
          </button>
        </div>

        {/* Tuning band */}
        <div className="mt-6" aria-hidden="true">
          <div className="relative h-9 rounded-lg bg-black/20 px-3">
            <div className="absolute inset-x-3 top-1/2 flex -translate-y-1/2 justify-between">
              {Array.from({ length: 25 }, (_, i) => (
                <span
                  key={i}
                  className={`w-px bg-paper/45 ${i % 4 === 0 ? "h-4" : "h-2"}`}
                />
              ))}
            </div>
            <div className="absolute inset-x-3 inset-y-0">
              <span
                className="absolute inset-y-1 w-[3px] -translate-x-1/2 rounded-full bg-marigold shadow-[0_0_12px_rgb(242_163_27/0.9)] transition-[left] duration-300 ease-linear"
                style={{ left: `${needle}%` }}
              />
            </div>
          </div>
        </div>

        {/* Tune between languages */}
        <div
          role="group"
          aria-label={t.radio.listenIn}
          className="mt-4 flex flex-wrap gap-1.5"
        >
          {UI_LANGS.map((code) => {
            const selected = code === heardIn;
            return (
              <button
                key={code}
                type="button"
                lang={code}
                onClick={() => {
                  setHeardIn(code);
                  setWithin(0);
                }}
                aria-pressed={selected}
                className={`inline-flex min-h-10 items-center rounded-full px-3.5 text-sm font-medium !leading-normal transition-colors sm:min-h-9 ${selected ? "bg-paper text-leaf" : "bg-paper/10 hover:bg-paper/20"}`}
              >
                {languageInfo(code).nativeName}
              </button>
            );
          })}
        </div>
      </div>

      {/* Speaker grille, or the script when the card is opened up */}
      {showScript ? (
        <ol className="muggu-light space-y-1 border-t border-paper/10 px-4 py-5 sm:px-5">
          {bulletin.lines.map((item, index) => {
            const active = index === line && playing;
            return (
              <li
                key={item.text.en}
                className={`rounded-xl px-3 py-2.5 transition-colors duration-500 ${active ? "bg-paper/12" : ""}`}
              >
                {item.feeling ? (
                  <span className="mb-1 inline-block rounded-full bg-marigold/20 px-2 py-0.5 text-[0.7rem] font-semibold uppercase tracking-wider text-marigold">
                    {item.feeling}
                  </span>
                ) : null}
                <p
                  lang={heardIn}
                  className={`font-display text-lg transition-colors duration-500 ${active ? "text-paper" : "text-paper/60"}`}
                >
                  {item.text[heardIn]}
                </p>
              </li>
            );
          })}
        </ol>
      ) : (
        <div className="muggu-light border-t border-paper/10 px-6 py-5 sm:px-7">
          <p
            lang={heardIn}
            key={`${line}-${heardIn}`}
            className="animate-rise font-display text-lg text-paper/90"
          >
            {bulletin.lines[line].text[heardIn]}
          </p>
        </div>
      )}
    </section>
  );
}
