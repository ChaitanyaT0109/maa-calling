"use client";

import { useEffect, useRef, useState } from "react";
import { MicIcon } from "@/components/ui/Icons";

type State = "idle" | "recording" | "tidying";

interface Copy {
  speak: string;
  stop: string;
  tidying: string;
  micBlocked: string;
  notHeard: string;
  failed: string;
}

/** Dictate takes clips of up to 30 seconds; stop a little before. */
const MAX_SECONDS = 28;

/**
 * Speak a reply in place of typing it.
 * Press, talk, press again. The clip goes to Sarvam Dictate, which returns
 * what was meant without the fillers, and that text is handed back to be
 * checked and sent. The clip itself is not kept anywhere.
 */
export function DictateButton({
  lang,
  copy,
  onText,
}: {
  /** The language the reader has chosen. */
  lang: string;
  copy: Copy;
  /** The tidied text, and what was actually heard. */
  onText: (text: string, heard: string) => void;
}) {
  const [state, setState] = useState<State>("idle");
  const [seconds, setSeconds] = useState(0);
  const [trouble, setTrouble] = useState("");
  const recorder = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const startedAt = useRef(0);
  const stopTimer = useRef<number | undefined>(undefined);

  const release = () => {
    window.clearTimeout(stopTimer.current);
    stream.current?.getTracks().forEach((track) => track.stop());
    stream.current = null;
    recorder.current = null;
  };

  // Closing the pop-up lets go of the microphone.
  useEffect(() => release, []);

  useEffect(() => {
    if (state !== "recording") return;
    const tick = window.setInterval(
      () => setSeconds(Math.floor((performance.now() - startedAt.current) / 1000)),
      250,
    );
    return () => window.clearInterval(tick);
  }, [state]);

  const tidy = async (clip: Blob, length: number) => {
    if (length < 1 || clip.size === 0) {
      setState("idle");
      return setTrouble(copy.notHeard);
    }
    setState("tidying");
    const form = new FormData();
    form.append("audio", new File([clip], "reply", { type: clip.type.split(";")[0] || "audio/webm" }));
    form.append("seconds", length.toFixed(1));
    form.append("lang", lang);
    try {
      const response = await fetch("/api/dictate", { method: "POST", body: form });
      if (response.ok) {
        const { text, transcript } = (await response.json()) as { text: string; transcript: string };
        onText(text, transcript);
      } else {
        setTrouble(response.status === 422 ? copy.notHeard : copy.failed);
      }
    } catch {
      setTrouble(copy.failed);
    }
    setState("idle");
  };

  const start = async () => {
    setTrouble("");
    if (!navigator.mediaDevices || typeof MediaRecorder === "undefined") {
      return setTrouble(copy.micBlocked);
    }
    try {
      const audio = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.current = audio;
      const pieces: Blob[] = [];
      const taking = new MediaRecorder(audio);
      taking.ondataavailable = (event) => {
        if (event.data.size > 0) pieces.push(event.data);
      };
      taking.onstop = () => {
        const length = Math.min((performance.now() - startedAt.current) / 1000, MAX_SECONDS);
        const clip = new Blob(pieces, { type: taking.mimeType });
        release();
        void tidy(clip, length);
      };
      recorder.current = taking;
      startedAt.current = performance.now();
      setSeconds(0);
      taking.start();
      setState("recording");
      stopTimer.current = window.setTimeout(() => {
        if (taking.state === "recording") taking.stop();
      }, MAX_SECONDS * 1000);
    } catch {
      release();
      setTrouble(copy.micBlocked);
    }
  };

  const press = () => {
    if (state === "idle") void start();
    else if (state === "recording" && recorder.current?.state === "recording") {
      recorder.current.stop();
    }
  };

  const recording = state === "recording";
  return (
    <div>
      <button
        type="button"
        onClick={press}
        disabled={state === "tidying"}
        aria-pressed={recording}
        className={`inline-flex h-11 items-center gap-2.5 rounded-full border-[1.5px] px-4 text-[0.95rem] font-semibold transition-colors disabled:opacity-70 ${
          recording
            ? "border-leaf bg-leaf text-paper"
            : "border-ink/15 bg-card/70 text-ink hover:border-ink/40"
        }`}
      >
        {recording ? (
          <span aria-hidden="true" className="size-2.5 animate-pulse rounded-full bg-marigold" />
        ) : (
          <MicIcon size={18} className="text-marigold-deep" />
        )}
        {state === "idle" ? copy.speak : state === "recording" ? copy.stop : copy.tidying}
        {recording ? <span className="tabular-nums opacity-80">0:{String(seconds).padStart(2, "0")}</span> : null}
      </button>
      <p role="status" className="mt-2 min-h-5 text-sm font-medium text-kumkum-deep">
        {trouble}
      </p>
    </div>
  );
}
