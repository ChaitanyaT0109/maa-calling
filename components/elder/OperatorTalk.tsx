"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { HeadsetIcon, MoonIcon, PhoneOffIcon } from "@/components/ui/Icons";
import { startMockTalk, TalkRefused, type Talk, type TalkRole } from "@/lib/operator/talk";

export interface OperatorCopy {
  or: string;
  hint: string;
  connecting: string;
  speaking: string;
  listening: string;
  end: string;
  ai: string;
  resting: string;
  restingHint: string;
  hadOne: string;
  unreachable: string;
  you: string;
  her: string;
  /** Shared with the dial. */
  sending: string;
  sent: string;
  micBlocked: string;
  notHeard: string;
  failed: string;
}

type Status = "loading" | "off" | "ready" | "resting" | "had_one";
type Phase = "idle" | "connecting" | "talking" | "sending" | "sent" | "problem";

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

/**
 * The second way in on her page: a short talk with the operator, who asks
 * who the word is for and when they should call. The dial above stays the
 * everyday way. This one costs by the minute, so it is offered only while
 * the day's minutes last, runs two minutes at most, and steps aside for the
 * dial whenever anything is wrong.
 */
export function OperatorTalk({
  copy,
  lang,
  languageName,
  elderId,
}: {
  copy: OperatorCopy;
  /** The language of her page, which the operator starts in. */
  lang: string;
  /** That language by the name Sarvam's agents use. */
  languageName: string;
  elderId: string;
}) {
  const [status, setStatus] = useState<Status>("loading");
  const [mode, setMode] = useState<"live" | "mock">("live");
  const [limit, setLimit] = useState(120);
  const [phase, setPhase] = useState<Phase>("idle");
  const [trouble, setTrouble] = useState("");
  const [state, setState] = useState<"speaking" | "listening">("speaking");
  /** The last few lines on screen, each with its place in the talk. */
  const [lines, setLines] = useState<{ at: number; role: TalkRole; text: string }[]>([]);
  const [elapsed, setElapsed] = useState(0);
  const talk = useRef<Talk | null>(null);
  const said = useRef<{ role: TalkRole; text: string }[]>([]);
  const startedAt = useRef(0);
  const finishing = useRef(false);
  const recorder = useRef<MediaRecorder | null>(null);
  const mic = useRef<MediaStream | null>(null);
  const pieces = useRef<Blob[]>([]);
  const endButton = useRef<HTMLButtonElement>(null);

  /** Asks the server whether the operator is free. Anything unclear counts as not offered. */
  const read = useCallback(async (): Promise<{ state: Status; mode?: "live" | "mock"; talkSeconds?: number }> => {
    try {
      const response = await fetch(`/api/operator?lang=${encodeURIComponent(lang)}`, { cache: "no-store" });
      const body = (await response.json()) as { state?: Status; mode?: "live" | "mock"; talkSeconds?: number };
      return response.ok && body.state ? { ...body, state: body.state } : { state: "off" };
    } catch {
      return { state: "off" };
    }
  }, [lang]);
  const ask = useCallback(async () => {
    const answer = await read();
    setStatus(answer.state);
    if (answer.mode) setMode(answer.mode);
    if (answer.talkSeconds) setLimit(answer.talkSeconds);
  }, [read]);

  useEffect(() => {
    let here = true;
    void read().then((answer) => {
      if (!here) return;
      setStatus(answer.state);
      if (answer.mode) setMode(answer.mode);
      if (answer.talkSeconds) setLimit(answer.talkSeconds);
    });
    return () => {
      here = false;
    };
  }, [read]);

  const letGo = () => {
    mic.current?.getTracks().forEach((track) => track.stop());
    mic.current = null;
  };

  /** Her side of the sound, kept so the card can carry her voice. Best effort: a talk without it still makes a card. */
  const keepHerVoice = async () => {
    try {
      if (typeof MediaRecorder === "undefined") return;
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mic.current = stream;
      pieces.current = [];
      const taking = new MediaRecorder(stream);
      taking.ondataavailable = (event) => {
        if (event.data.size > 0) pieces.current.push(event.data);
      };
      taking.start();
      recorder.current = taking;
    } catch {
      recorder.current = null;
    }
  };
  const herVoice = () =>
    new Promise<Blob | null>((resolve) => {
      const taking = recorder.current;
      recorder.current = null;
      if (!taking || taking.state !== "recording") {
        letGo();
        return resolve(null);
      }
      taking.onstop = () => {
        letGo();
        resolve(pieces.current.length > 0 ? new Blob(pieces.current, { type: taking.mimeType }) : null);
      };
      taking.stop();
    });

  const fail = (message: string) => {
    setTrouble(message);
    setPhase("problem");
  };

  const finish = useCallback(async () => {
    if (finishing.current) return;
    finishing.current = true;
    const current = talk.current;
    talk.current = null;
    const seconds = Math.max(1, (performance.now() - startedAt.current) / 1000);
    await current?.stop();
    const clip = await herVoice();
    const all = said.current;
    void ask();
    if (!current || !all.some((line) => line.role === "you")) return fail(copy.notHeard);
    setPhase("sending");
    const form = new FormData();
    form.append("said", JSON.stringify(all));
    form.append("from", elderId);
    form.append("lang", lang);
    form.append("ref", current.ref);
    form.append("seconds", seconds.toFixed(1));
    if (clip) form.append("audio", new File([clip], "talk", { type: clip.type.split(";")[0] || "audio/webm" }));
    try {
      const response = await fetch("/api/operator/word", { method: "POST", body: form });
      if (response.ok) setPhase("sent");
      else fail(response.status === 422 ? copy.notHeard : copy.failed);
    } catch {
      fail(copy.failed);
    }
    // herVoice and fail only touch refs and setters, which never change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ask, copy.failed, copy.notHeard, elderId, lang]);

  const begin = async () => {
    finishing.current = false;
    said.current = [];
    setLines([]);
    setElapsed(0);
    setState("speaking");
    setPhase("connecting");
    const events = {
      onLine: (role: TalkRole, text: string) => {
        said.current = [...said.current, { role, text }];
        setLines(said.current.map((line, at) => ({ ...line, at })).slice(-3));
      },
      onState: setState,
      onEnd: () => void finish(),
    };
    try {
      if (mode === "mock") {
        talk.current = startMockTalk(lang, events);
      } else {
        // Sarvam's SDK is loaded only now, when she has asked for the operator.
        const { startLiveTalk } = await import("@/lib/operator/liveTalk");
        talk.current = await startLiveTalk({ languageName, events });
        void keepHerVoice();
      }
      startedAt.current = performance.now();
      setPhase("talking");
    } catch (error) {
      letGo();
      const why = error instanceof TalkRefused ? error.why : "unreachable";
      if (why === "resting" || why === "had_one") {
        setStatus(why);
        setPhase("idle");
      } else {
        fail(why === "mic" ? copy.micBlocked : copy.unreachable);
      }
      void ask();
    }
  };

  // The clock, and the two minute limit.
  useEffect(() => {
    if (phase !== "talking") return;
    endButton.current?.focus();
    const beat = setInterval(() => {
      const seconds = (performance.now() - startedAt.current) / 1000;
      setElapsed(seconds);
      if (seconds >= limit) void finish();
    }, 500);
    return () => clearInterval(beat);
  }, [phase, limit, finish]);

  // Leaving the page hangs up.
  useEffect(
    () => () => {
      void talk.current?.stop();
      mic.current?.getTracks().forEach((track) => track.stop());
    },
    [],
  );

  // After the last screen, her page rests on the dial again.
  useEffect(() => {
    if (phase !== "sent" && phase !== "problem") return;
    const rest = setTimeout(() => setPhase("idle"), 7000);
    return () => clearTimeout(rest);
  }, [phase]);

  if (status === "loading" || status === "off") return null;
  const resting = status === "resting" || status === "had_one";
  const open = phase !== "idle";

  return (
    <div lang={lang} className="mt-8 flex w-full max-w-md flex-col items-center border-t border-dashed border-ink/20 pt-7 text-center">
      {resting ? (
        <>
          <p className="inline-flex min-h-14 items-center gap-3 rounded-full border-[1.5px] border-line bg-paper-deep/70 px-6 text-xl font-semibold text-ink-faint">
            <MoonIcon size={24} />
            {status === "had_one" ? copy.hadOne : copy.resting}
          </p>
          <p className="mt-3 text-lg leading-8 text-ink-soft">{copy.restingHint}</p>
        </>
      ) : (
        <>
          <button
            type="button"
            onClick={() => void begin()}
            disabled={open}
            className="inline-flex min-h-16 items-center gap-3 rounded-full border-2 border-leaf bg-card px-7 text-xl font-semibold text-leaf shadow-card transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.98] disabled:opacity-60"
          >
            <HeadsetIcon size={26} />
            {copy.or}
          </button>
          <p className="mt-3 text-lg leading-8 text-ink-soft">{copy.hint}</p>
        </>
      )}

      {open ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={copy.her}
          className="muggu fixed inset-0 z-50 flex flex-col items-center overflow-y-auto bg-paper px-5 py-6 text-center"
        >
          <p className="self-end font-semibold tabular-nums text-leaf" aria-hidden={phase !== "talking"}>
            {phase === "talking" ? `${clock(elapsed)} / ${clock(limit)}` : "\u00a0"}
          </p>
          <span className="relative mt-4 flex size-28 items-center justify-center rounded-full bg-leaf text-marigold">
            {phase === "talking" || phase === "connecting" ? (
              <span aria-hidden="true" className="absolute inset-0 animate-ring rounded-full bg-leaf-soft" />
            ) : null}
            <HeadsetIcon size={48} className="relative" />
          </span>

          <div className="mt-6 w-full max-w-md flex-1" aria-live="polite">
            {phase === "connecting" ? (
              <p className="animate-rise font-display text-3xl font-semibold !leading-snug sm:text-4xl">{copy.connecting}</p>
            ) : null}
            {phase === "talking" ? (
              <>
                <p className="font-display text-2xl font-semibold !leading-snug text-leaf sm:text-3xl">
                  {state === "speaking" ? copy.speaking : copy.listening}
                </p>
                <ul className="mt-5 space-y-3 text-left">
                  {lines.map((line) => (
                    <li
                      key={line.at}
                      className={`animate-rise rounded-2xl border px-4 py-3 ${
                        line.role === "you" ? "border-marigold/40 bg-marigold-tint/55" : "border-line bg-card"
                      }`}
                    >
                      <p className={`text-xs font-semibold uppercase tracking-[0.16em] ${line.role === "you" ? "text-marigold-deep" : "text-leaf"}`}>
                        {line.role === "you" ? copy.you : copy.her}
                      </p>
                      <p className="mt-1 font-display text-xl leading-8">{line.text}</p>
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
            {phase === "sending" ? (
              <p className="animate-rise font-display text-3xl font-semibold !leading-snug text-leaf sm:text-4xl">{copy.sending}</p>
            ) : null}
            {phase === "sent" ? (
              <p className="animate-rise font-display text-3xl font-semibold !leading-snug text-leaf sm:text-4xl">{copy.sent}</p>
            ) : null}
            {phase === "problem" ? (
              <p className="animate-rise font-display text-3xl font-semibold !leading-snug sm:text-4xl">{trouble}</p>
            ) : null}
          </div>

          {phase === "talking" || phase === "connecting" ? (
            <button
              ref={endButton}
              type="button"
              onClick={() => void finish()}
              disabled={phase === "connecting"}
              className="mt-6 inline-flex min-h-16 w-full max-w-md items-center justify-center gap-3 rounded-full bg-kumkum px-8 text-2xl font-semibold text-white shadow-[0_10px_24px_-10px_rgb(191_53_32/0.7)] transition-transform duration-200 active:scale-[0.98] disabled:opacity-50"
            >
              <PhoneOffIcon size={26} />
              {copy.end}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setPhase("idle")}
              disabled={phase === "sending"}
              className="mt-6 inline-flex min-h-14 items-center justify-center rounded-full border-[1.5px] border-ink/20 bg-card px-8 text-xl font-semibold disabled:opacity-0"
            >
              {copy.end}
            </button>
          )}
          <p className="mt-4 max-w-md text-base text-ink-faint">{copy.ai}</p>
        </div>
      ) : null}
    </div>
  );
}
