"use client";

import { useEffect, useRef, useState } from "react";
import { DialMark } from "@/components/brand/DialMark";
import { Waveform } from "@/components/voice/Waveform";
import { reportToTour } from "@/lib/tour/report";

type Phase = "idle" | "dialling" | "listening" | "sending" | "sent" | "problem";

interface Copy {
  press: string;
  pressHint: string;
  dialling: string;
  listening: string;
  listeningHint: string;
  hangUp: string;
  sending: string;
  sent: string;
  micBlocked: string;
  notHeard: string;
  failed: string;
}

/** Speech to text takes clips of up to 30 seconds; stop a little before. */
const MAX_SECONDS = 28;
const DIAL_TURN_MS = 1900;
const REST_AFTER_MS = 7000;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * The elder's whole interface: one dial.
 * Press it and it turns and springs back like a rotary phone, then it is
 * listening. Press again and what was said is sent to the family as a call
 * card, in the speaker's own voice. Type is large, there is one action, and
 * nothing on the page needs reading skill beyond a single line.
 */
export function OperatorDial({
  copy,
  lang,
  elderId,
}: {
  copy: Copy;
  /** The language of this page, which is the language she will speak. */
  lang: string;
  /** Whose phone this is. */
  elderId: string;
}) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [trouble, setTrouble] = useState("");
  const [tick, setTick] = useState(0);
  const recorder = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const startedAt = useRef(0);
  const timers = useRef<number[]>([]);

  const later = (run: () => void, ms: number) => {
    timers.current.push(window.setTimeout(run, ms));
  };
  const release = () => {
    stream.current?.getTracks().forEach((track) => track.stop());
    stream.current = null;
    recorder.current = null;
  };

  useEffect(() => {
    if (phase !== "listening") return;
    const beat = setInterval(() => setTick((value) => value + 1), 900);
    return () => clearInterval(beat);
  }, [phase]);

  // Leaving the page hangs up.
  useEffect(
    () => () => {
      timers.current.forEach((id) => window.clearTimeout(id));
      stream.current?.getTracks().forEach((track) => track.stop());
    },
    [],
  );

  const fail = (message: string) => {
    release();
    setTrouble(message);
    setPhase("problem");
    later(() => setPhase("idle"), REST_AFTER_MS);
  };

  const send = async (clip: Blob, seconds: number) => {
    if (seconds < 1 || clip.size === 0) return fail(copy.notHeard);
    setPhase("sending");
    const form = new FormData();
    const type = clip.type.split(";")[0] || "audio/webm";
    form.append("audio", new File([clip], "word", { type }));
    form.append("from", elderId);
    // She is speaking the language her page is in.
    form.append("lang", lang);
    form.append("seconds", seconds.toFixed(1));
    try {
      const response = await fetch("/api/words", { method: "POST", body: form });
      if (response.ok) {
        reportToTour("word-sent");
        setPhase("sent");
        later(() => setPhase("idle"), REST_AFTER_MS);
      } else {
        fail(response.status === 422 ? copy.notHeard : copy.failed);
      }
    } catch {
      fail(copy.failed);
    }
  };

  const begin = async () => {
    if (!navigator.mediaDevices || typeof MediaRecorder === "undefined") {
      return fail(copy.micBlocked);
    }
    setPhase("dialling");
    try {
      // The dial turns while the phone asks to use the microphone.
      const [audio] = await Promise.all([
        navigator.mediaDevices.getUserMedia({ audio: true }),
        wait(DIAL_TURN_MS),
      ]);
      stream.current = audio;
      const pieces: Blob[] = [];
      const taking = new MediaRecorder(audio);
      taking.ondataavailable = (event) => {
        if (event.data.size > 0) pieces.push(event.data);
      };
      taking.onstop = () => {
        const seconds = (performance.now() - startedAt.current) / 1000;
        const clip = new Blob(pieces, { type: taking.mimeType });
        release();
        void send(clip, Math.min(seconds, MAX_SECONDS));
      };
      recorder.current = taking;
      startedAt.current = performance.now();
      taking.start();
      setPhase("listening");
      later(() => {
        if (taking.state === "recording") taking.stop();
      }, MAX_SECONDS * 1000);
    } catch {
      fail(copy.micBlocked);
    }
  };

  const press = () => {
    if (phase === "idle" || phase === "problem" || phase === "sent") void begin();
    else if (phase === "listening" && recorder.current?.state === "recording") {
      recorder.current.stop();
    }
  };

  const listening = phase === "listening";
  const green = listening || phase === "sent" || phase === "sending";

  return (
    <div className="flex flex-col items-center text-center">
      <button
        type="button"
        onClick={press}
        disabled={phase === "dialling" || phase === "sending"}
        aria-label={listening ? copy.hangUp : copy.press}
        className="group relative flex size-64 items-center justify-center rounded-full transition-transform duration-200 active:scale-[0.97] sm:size-72"
      >
        <span
          aria-hidden="true"
          className={`absolute inset-0 animate-ring rounded-full ${green ? "bg-leaf-soft" : "bg-kumkum"}`}
        />
        <span
          aria-hidden="true"
          className={`absolute inset-0 animate-ring rounded-full opacity-15 [animation-delay:1.2s] ${green ? "bg-leaf-soft" : "bg-kumkum"}`}
        />
        <span
          className={`relative block size-full ${phase === "sending" ? "animate-[spin_2.4s_cubic-bezier(0.5,0.1,0.3,0.9)_infinite]" : ""}`}
        >
          <DialMark
            size={288}
            className={`size-full drop-shadow-[0_24px_40px_rgb(92_64_28/0.35)] transition-[transform,color] ease-[cubic-bezier(0.3,0.7,0.2,1)] ${
              phase === "dialling"
                ? "rotate-[300deg] duration-[900ms]"
                : "rotate-0 duration-[1100ms]"
            } ${green ? "text-leaf" : "text-kumkum"}`}
            holeColor="var(--color-paper)"
          />
        </span>
      </button>

      <div lang={lang} className="mt-10 min-h-36" aria-live="polite">
        {phase === "idle" ? (
          <div key="idle" className="animate-rise">
            <p className="font-display text-4xl font-semibold !leading-[1.3] sm:text-5xl">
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
            className="animate-rise font-display text-4xl font-semibold !leading-[1.3] sm:text-5xl"
          >
            {copy.dialling}
          </p>
        ) : null}
        {listening ? (
          <div key="listening" className="animate-rise">
            <p className="font-display text-4xl font-semibold !leading-[1.3] text-leaf sm:text-5xl">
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
        {phase === "sending" ? (
          <p
            key="sending"
            className="animate-rise font-display text-4xl font-semibold !leading-[1.3] text-leaf sm:text-5xl"
          >
            {copy.sending}
          </p>
        ) : null}
        {phase === "sent" ? (
          <p
            key="sent"
            className="mx-auto max-w-xl animate-rise font-display text-3xl font-semibold !leading-snug text-leaf sm:text-4xl"
          >
            {copy.sent}
          </p>
        ) : null}
        {phase === "problem" ? (
          <p
            key="problem"
            className="mx-auto max-w-xl animate-rise font-display text-3xl font-semibold !leading-snug sm:text-4xl"
          >
            {trouble}
          </p>
        ) : null}
      </div>
    </div>
  );
}
