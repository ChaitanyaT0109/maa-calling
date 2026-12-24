"use client";

import { useEffect, useState } from "react";
import { DialMark } from "@/components/brand/DialMark";
import { Waveform } from "@/components/voice/Waveform";

type Phase = "idle" | "dialling" | "listening";

interface Copy {
  press: string;
  pressHint: string;
  dialling: string;
  listening: string;
  listeningHint: string;
  hangUp: string;
}

/**
 * The elder's whole interface: one dial.
 * Press it and it turns and springs back like a rotary phone, then the
 * operator is on the line. Type is large, there is one action, and nothing
 * on the page needs reading skill beyond a single line.
 */
export function OperatorDial({ copy, lang }: { copy: Copy; lang: string }) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (phase !== "dialling") return;
    const connected = setTimeout(() => setPhase("listening"), 1900);
    return () => clearTimeout(connected);
  }, [phase]);

  useEffect(() => {
    if (phase !== "listening") return;
    const beat = setInterval(() => setTick((value) => value + 1), 900);
    return () => clearInterval(beat);
  }, [phase]);

  const listening = phase === "listening";

  return (
    <div className="flex flex-col items-center text-center">
      <button
        type="button"
        onClick={() => setPhase(phase === "idle" ? "dialling" : "idle")}
        aria-label={listening ? copy.hangUp : copy.press}
        className="group relative flex size-64 items-center justify-center rounded-full transition-transform duration-200 active:scale-[0.97] sm:size-72"
      >
        <span
          aria-hidden="true"
          className={`absolute inset-0 rounded-full ${listening ? "animate-ring bg-leaf-soft" : "animate-ring bg-kumkum"}`}
        />
        <span
          aria-hidden="true"
          className={`absolute inset-0 rounded-full ${listening ? "bg-leaf-soft" : "bg-kumkum"} opacity-15 [animation-delay:1.2s] animate-ring`}
        />
        <DialMark
          size={288}
          className={`relative size-full drop-shadow-[0_24px_40px_rgb(92_64_28/0.35)] transition-[transform,color] ease-[cubic-bezier(0.3,0.7,0.2,1)] ${
            phase === "dialling"
              ? "rotate-[300deg] duration-[900ms]"
              : "rotate-0 duration-[1100ms]"
          } ${listening ? "text-leaf" : "text-kumkum"}`}
          holeColor="var(--color-paper)"
        />
      </button>

      <div lang={lang} className="mt-10 min-h-36" aria-live="polite">
        {phase === "idle" ? (
          <div key="idle" className="animate-rise">
            <p className="font-display text-4xl font-semibold sm:text-5xl">
              {copy.press}
            </p>
            <p className="mx-auto mt-4 max-w-md text-xl text-ink-soft">
              {copy.pressHint}
            </p>
          </div>
        ) : null}
        {phase === "dialling" ? (
          <p
            key="dialling"
            className="animate-rise font-display text-4xl font-semibold sm:text-5xl"
          >
            {copy.dialling}
          </p>
        ) : null}
        {listening ? (
          <div key="listening" className="animate-rise">
            <p className="font-display text-4xl font-semibold text-leaf sm:text-5xl">
              {copy.listening}
            </p>
            <Waveform
              seed={11 + tick}
              bars={32}
              progress={1}
              playing
              className="mx-auto mt-5 h-12 max-w-xs"
              playedClass="bg-leaf-soft animate-wave"
            />
            <p className="mx-auto mt-4 max-w-md text-xl text-ink-soft">
              {copy.listeningHint}
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
