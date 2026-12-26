"use client";

import { useEffect, useRef, useState } from "react";
import { CameraIcon, ShieldIcon, SpeakerIcon } from "@/components/ui/Icons";
import { arriveAt } from "@/lib/arrive";

/** The home page can point straight at this part of her page, as #paper. */
const arrive = arriveAt("paper");

export interface PaperCopy {
  show: string;
  hint: string;
  reading: string;
  readForYou: string;
  listen: string;
  shown: string;
  waitTitle: string;
  toldAtOnce: string;
  unreadable: string;
  enough: string;
  close: string;
  sampleBill: string;
  sampleNotice: string;
  failed: string;
}

type Phase = "idle" | "reading" | "done" | "problem";
interface Told {
  id: string;
  text: string;
  tag: string;
  warn: boolean;
  hasVoice: boolean;
}

const LONGEST_SIDE = 1600;
const ASK_EVERY_MS = 1500;
const ASK_TIMES = 40;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** A phone photo is several megabytes. It is made smaller here, before it leaves her phone. */
async function smaller(file: Blob): Promise<Blob> {
  try {
    const picture = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, LONGEST_SIDE / Math.max(picture.width, picture.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(picture.width * scale);
    canvas.height = Math.round(picture.height * scale);
    canvas.getContext("2d")?.drawImage(picture, 0, 0, canvas.width, canvas.height);
    const made = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.82));
    return made ?? file;
  } catch {
    return file;
  }
}

/**
 * The third thing on her page: show a paper. One press opens the camera. The
 * page is read by Sarvam Document AI, explained in a sentence or two, and
 * read aloud to her; her family gets the photo and the explanation. If the
 * paper presses her to pay or to share a code, she is told to wait and ask
 * her family first.
 */
export function ShowPaper({
  copy,
  lang,
  elderId,
  sample,
}: {
  copy: PaperCopy;
  lang: string;
  elderId: string;
  /** The sample family may use a made-up paper, for visitors with none at hand. */
  sample: boolean;
}) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [trouble, setTrouble] = useState("");
  const [told, setTold] = useState<Told | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const voice = useRef<HTMLAudioElement | null>(null);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      voice.current?.pause();
    };
  }, []);

  const fail = (message: string) => {
    setTrouble(message);
    setPhase("problem");
  };

  const play = (id: string) => {
    voice.current?.pause();
    const sound = new Audio(`/api/papers/${encodeURIComponent(id)}/audio`);
    voice.current = sound;
    // A phone may refuse sound that she did not ask for. Listen again is right there.
    void sound.play().catch(() => {});
  };

  const send = async (photo: Blob, name = "paper.jpg") => {
    setTold(null);
    setPreview((before) => {
      if (before) URL.revokeObjectURL(before);
      return URL.createObjectURL(photo);
    });
    setPhase("reading");
    try {
      const small = await smaller(photo);
      const form = new FormData();
      form.append("image", new File([small], name, { type: small.type === "image/png" ? "image/png" : "image/jpeg" }));
      form.append("from", elderId);
      form.append("lang", lang);
      const started = await fetch("/api/papers", { method: "POST", body: form });
      if (!started.ok) return fail(started.status === 429 ? copy.enough : copy.failed);
      const { id, kind } = (await started.json()) as { id: string; kind: string };
      const where = `/api/papers/${encodeURIComponent(id)}?from=${encodeURIComponent(elderId)}&lang=${encodeURIComponent(lang)}&kind=${encodeURIComponent(kind)}`;
      for (let asked = 0; asked < ASK_TIMES; asked++) {
        await wait(ASK_EVERY_MS);
        if (!alive.current) return;
        const response = await fetch(where, { cache: "no-store" });
        const body = (await response.json().catch(() => ({}))) as { state?: string; told?: string; tag?: string; warn?: boolean; hasVoice?: boolean };
        if (body.state === "reading") continue;
        if (body.state === "done" && body.told) {
          setTold({ id, text: body.told, tag: body.tag ?? lang, warn: Boolean(body.warn), hasVoice: Boolean(body.hasVoice) });
          setPhase("done");
          if (body.hasVoice) play(id);
          return;
        }
        return fail(body.state === "unreadable" ? copy.unreadable : copy.failed);
      }
      fail(copy.failed);
    } catch {
      fail(copy.failed);
    }
  };

  const sendSample = async (name: string) => {
    try {
      const response = await fetch(`/samples/${name}.jpg`);
      if (!response.ok) throw new Error("no sample");
      await send(await response.blob(), `${name}.jpg`);
    } catch {
      fail(copy.failed);
    }
  };

  const close = () => {
    voice.current?.pause();
    setPhase("idle");
  };
  const open = phase !== "idle";

  return (
    <div id="paper" ref={arrive} lang={lang} className="mt-8 flex w-full max-w-md scroll-mt-24 flex-col items-center border-t border-dashed border-ink/20 pt-7 text-center">
      <input
        ref={input}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void send(file);
        }}
      />
      <button
        type="button"
        onClick={() => input.current?.click()}
        disabled={open}
        className="inline-flex min-h-16 items-center gap-3 rounded-full border-2 border-marigold-deep bg-card px-7 text-xl font-semibold text-marigold-deep shadow-card transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.98] disabled:opacity-60"
      >
        <CameraIcon size={26} />
        {copy.show}
      </button>
      <p className="mt-3 text-lg leading-8 text-ink-soft">{copy.hint}</p>
      {sample ? (
        <p className="mt-1 flex flex-col items-center text-base">
          <button type="button" onClick={() => void sendSample("sample-bill")} disabled={open} className="inline-flex min-h-11 items-center px-2 font-semibold text-kumkum-deep underline-offset-4 hover:underline">
            {copy.sampleBill}
          </button>
          <button type="button" onClick={() => void sendSample("sample-notice")} disabled={open} className="inline-flex min-h-11 items-center px-2 font-semibold text-kumkum-deep underline-offset-4 hover:underline">
            {copy.sampleNotice}
          </button>
        </p>
      ) : null}

      {open ? (
        <div role="dialog" aria-modal="true" aria-label={copy.show} className="muggu fixed inset-0 z-50 flex flex-col items-center overflow-y-auto bg-paper px-5 py-6 text-center">
          {preview ? (
            <span className={`relative mt-2 block h-40 w-32 shrink-0 -rotate-2 overflow-hidden rounded-lg border bg-card shadow-card ${told?.warn ? "border-kumkum/50" : "border-line"}`}>
              {/* Her own photo, straight from her phone: nothing is fetched for it. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={preview} alt="" className="size-full object-cover" />
              {phase === "reading" ? <span aria-hidden="true" className="paper-scan absolute inset-x-0 h-0.5 bg-marigold" /> : null}
            </span>
          ) : null}

          <div className="mt-6 w-full max-w-md flex-1" aria-live="polite">
            {phase === "reading" ? (
              <p className="animate-rise font-display text-3xl font-semibold !leading-snug sm:text-4xl">{copy.reading}</p>
            ) : null}
            {phase === "done" && told ? (
              <div className="animate-rise">
                <p className={`flex items-center justify-center gap-2 text-sm font-semibold uppercase tracking-[0.18em] ${told.warn ? "text-kumkum-deep" : "text-marigold-deep"}`}>
                  {told.warn ? <ShieldIcon size={20} /> : null}
                  {told.warn ? copy.waitTitle : copy.readForYou}
                </p>
                <p
                  lang={told.tag}
                  className={`mt-4 rounded-2xl border p-5 text-left font-display text-2xl !leading-[1.6] ${
                    told.warn ? "border-kumkum/30 bg-kumkum-tint/70" : "border-line bg-card"
                  }`}
                >
                  {told.text}
                </p>
                {told.hasVoice ? (
                  <button
                    type="button"
                    onClick={() => play(told.id)}
                    className="mt-5 inline-flex min-h-16 w-full items-center justify-center gap-3 rounded-full bg-leaf px-8 text-xl font-semibold text-paper transition-transform duration-200 active:scale-[0.98]"
                  >
                    <SpeakerIcon size={26} />
                    {copy.listen}
                  </button>
                ) : null}
                <p className="mt-5 text-xl text-ink-soft">{told.warn ? copy.toldAtOnce : copy.shown}</p>
              </div>
            ) : null}
            {phase === "problem" ? (
              <p className="animate-rise font-display text-3xl font-semibold !leading-snug sm:text-4xl">{trouble}</p>
            ) : null}
          </div>

          <button
            type="button"
            onClick={close}
            disabled={phase === "reading"}
            className="mt-6 inline-flex min-h-14 items-center justify-center rounded-full border-[1.5px] border-ink/20 bg-card px-10 text-xl font-semibold disabled:opacity-0"
          >
            {copy.close}
          </button>
        </div>
      ) : null}
    </div>
  );
}
