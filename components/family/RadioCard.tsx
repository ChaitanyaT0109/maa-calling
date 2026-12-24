"use client";

import { useEffect, useState } from "react";
import { PauseIcon, PlayIcon } from "@/components/ui/Icons";
import type { Bulletin } from "@/lib/domain/types";

function clock(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(Math.round(seconds) % 60).padStart(2, "0")}`;
}

/**
 * Sunday family radio, drawn as a transistor set: a speaker grille, a tuning
 * band, one knob. While it plays, the needle moves along the band and each
 * line of the bulletin lights up as it is spoken.
 */
export function RadioCard({
  bulletin,
  showScript = false,
}: {
  bulletin: Bulletin;
  showScript?: boolean;
}) {
  const [playing, setPlaying] = useState(false);
  const [line, setLine] = useState(0);
  const [showEnglish, setShowEnglish] = useState(false);
  const total = bulletin.lines.length;

  useEffect(() => {
    if (!playing) return;
    // Until real audio is wired in, each line holds for a time set by its length.
    const hold = 1400 + bulletin.lines[line].text.length * 55;
    const next = setTimeout(() => {
      if (line + 1 >= total) {
        setPlaying(false);
        setLine(0);
      } else {
        setLine(line + 1);
      }
    }, hold);
    return () => clearTimeout(next);
  }, [playing, line, total, bulletin.lines]);

  const needle = total > 1 ? (line / (total - 1)) * 100 : 0;

  return (
    <section className="grain overflow-hidden rounded-card bg-leaf text-paper shadow-card">
      <div className="p-6 sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-marigold">
              Sunday family radio
            </p>
            <h3 className="mt-2 font-display text-2xl font-semibold leading-tight tracking-tight">
              {bulletin.title}
            </h3>
            <p lang="te" className="mt-1 font-display text-lg text-paper/75">
              {bulletin.nativeTitle}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPlaying((value) => !value)}
            aria-label={playing ? "Pause the bulletin" : "Play the bulletin"}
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
                className="absolute inset-y-1 w-[3px] -translate-x-1/2 rounded-full bg-marigold shadow-[0_0_12px_rgb(242_163_27/0.9)] transition-[left] duration-700 ease-out"
                style={{ left: `${needle}%` }}
              />
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2 text-sm text-paper/80">
          <span>{bulletin.weekLabel}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{clock(bulletin.durationSec)}</span>
          <span className="ml-auto flex gap-1.5">
            <button
              type="button"
              onClick={() => setShowEnglish(false)}
              aria-pressed={!showEnglish}
              className={`rounded-full px-3 py-1 font-medium transition-colors ${!showEnglish ? "bg-paper text-leaf" : "bg-paper/10 hover:bg-paper/20"}`}
            >
              <span lang="te" className="!leading-none">
                తెలుగు
              </span>
            </button>
            <button
              type="button"
              onClick={() => setShowEnglish(true)}
              aria-pressed={showEnglish}
              className={`rounded-full px-3 py-1 font-medium transition-colors ${showEnglish ? "bg-paper text-leaf" : "bg-paper/10 hover:bg-paper/20"}`}
            >
              English
            </button>
          </span>
        </div>
      </div>

      {/* Speaker grille, or the script when the card is opened up */}
      {showScript ? (
        <ol className="muggu-light space-y-1 border-t border-paper/10 px-4 py-5 sm:px-5">
          {bulletin.lines.map((item, index) => {
            const active = index === line && playing;
            return (
              <li
                key={item.text}
                className={`rounded-xl px-3 py-2.5 transition-colors duration-500 ${active ? "bg-paper/12" : ""}`}
              >
                {item.feeling ? (
                  <span className="mb-1 inline-block rounded-full bg-marigold/20 px-2 py-0.5 text-[0.7rem] font-semibold uppercase tracking-wider text-marigold">
                    {item.feeling}
                  </span>
                ) : null}
                <p
                  lang={showEnglish ? "en" : "te"}
                  className={`font-display text-lg transition-colors duration-500 ${active ? "text-paper" : "text-paper/60"}`}
                >
                  {showEnglish ? item.translation : item.text}
                </p>
              </li>
            );
          })}
        </ol>
      ) : (
        <div className="muggu-light border-t border-paper/10 px-6 py-5 sm:px-7">
          <p
            lang={showEnglish ? "en" : "te"}
            key={`${line}-${showEnglish}`}
            className="animate-rise font-display text-lg text-paper/90"
          >
            {showEnglish
              ? bulletin.lines[line].translation
              : bulletin.lines[line].text}
          </p>
        </div>
      )}
    </section>
  );
}
