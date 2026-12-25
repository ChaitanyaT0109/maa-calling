"use client";

import { useEffect, useRef, useState } from "react";
import { PauseIcon, PlayIcon } from "@/components/ui/Icons";
import { Waveform } from "./Waveform";

function clock(seconds: number): string {
  const whole = Math.max(0, Math.round(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

/**
 * A voice clip: one round button, the waveform, the time.
 * With a `src` it plays real audio. Without one it runs the same animation
 * on a timer, so the screens can be designed before any audio exists.
 */
export function VoiceNote({
  seed,
  durationSec,
  src,
  playLabel,
  pauseLabel,
  tone = "light",
}: {
  seed: number;
  durationSec: number;
  src?: string;
  /** Button names for screen readers, in the reader's language. */
  playLabel: string;
  pauseLabel: string;
  tone?: "light" | "dark";
}) {
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const audio = useRef<HTMLAudioElement | null>(null);
  const frame = useRef<number | null>(null);
  const startedAt = useRef(0);

  // A page that has been left stays in memory for the way back, so a clip
  // has to be told to stop: nobody should hear a voice from a screen they left.
  useEffect(() => {
    const element = audio.current;
    return () => {
      element?.pause();
      setPlaying(false);
    };
  }, []);

  useEffect(() => {
    if (!playing || src) return;
    startedAt.current = performance.now() - progress * durationSec * 1000;
    const tick = (now: number) => {
      const next = (now - startedAt.current) / (durationSec * 1000);
      if (next >= 1) {
        setProgress(0);
        setPlaying(false);
        return;
      }
      setProgress(next);
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
    return () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current);
    };
    // Progress is read once when playback starts; it must not restart the loop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, src, durationSec]);

  const toggle = () => {
    if (src && audio.current) {
      if (playing) audio.current.pause();
      else void audio.current.play();
    }
    setPlaying((value) => !value);
  };

  const dark = tone === "dark";

  return (
    <div className="flex items-center gap-4">
      {src ? (
        <audio
          ref={audio}
          src={src}
          preload="metadata"
          onTimeUpdate={(event) => {
            const el = event.currentTarget;
            if (el.duration) setProgress(el.currentTime / el.duration);
          }}
          onEnded={() => {
            setPlaying(false);
            setProgress(0);
          }}
        />
      ) : null}
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? pauseLabel : playLabel}
        aria-pressed={playing}
        className={`relative flex size-13 shrink-0 items-center justify-center rounded-full transition-transform duration-200 hover:scale-105 active:scale-95 ${dark ? "bg-marigold text-ink" : "bg-leaf text-paper shadow-[0_8px_20px_-8px_rgb(30_75_58/0.7)]"}`}
      >
        {!playing && progress === 0 ? (
          <span
            aria-hidden="true"
            className={`absolute inset-0 animate-ring rounded-full ${dark ? "bg-marigold" : "bg-leaf"}`}
          />
        ) : null}
        <span className="relative">
          {playing ? <PauseIcon size={22} /> : <PlayIcon size={22} />}
        </span>
      </button>
      <Waveform
        seed={seed}
        progress={progress}
        playing={playing}
        className="min-w-0 flex-1"
        playedClass={dark ? "bg-marigold" : "bg-leaf"}
        restClass={dark ? "bg-paper/25" : "bg-ink/20"}
      />
      <span
        className={`w-10 shrink-0 text-right text-sm font-medium tabular-nums ${dark ? "text-paper/80" : "text-ink-soft"}`}
      >
        {clock(playing || progress > 0 ? progress * durationSec : durationSec)}
      </span>
    </div>
  );
}
