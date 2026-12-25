"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CloseIcon } from "@/components/ui/Icons";
import { reportToTour } from "@/lib/tour/report";
import {
  TOUR_ELDER_PATH_KEY,
  TOUR_EVENT,
  TOUR_KEY,
  TOUR_STEPS,
  advance,
  isTourState,
  sampleVoiceFor,
  stepNumber,
  tourLine,
  tourPage,
  type TourEvent,
  type TourPage,
  type TourState,
} from "@/lib/tour/steps";

type Sample = "idle" | "sending" | "failed";

/**
 * The one-minute guide: a bar at the foot of the real screens that says what
 * to do next. It starts from the home page (?tour=1), lives only in this
 * browser tab, and can be closed at any point. The screens report what
 * happened; lib/tour/steps.ts decides what comes next.
 */
export function TourGuide({
  page,
  lang,
  elderId,
  elderName,
}: {
  /** The screen this bar is on. */
  page: TourPage;
  lang: string;
  elderId: string;
  /** Her name in English: the guide is in English. */
  elderName: string;
}) {
  const router = useRouter();
  const [state, setState] = useState<TourState | null>(null);
  const [sample, setSample] = useState<Sample>("idle");

  // Start from the link on the home page, or pick up where this tab left off.
  useEffect(() => {
    const url = new URL(window.location.href);
    let found: TourState | null = null;
    if (url.searchParams.get("tour") === "1" && page === "elder") {
      found = "1";
      sessionStorage.setItem(TOUR_KEY, found);
      sessionStorage.setItem(TOUR_ELDER_PATH_KEY, url.pathname);
      url.searchParams.delete("tour");
      window.history.replaceState(null, "", url.pathname + url.search);
    } else {
      const kept = sessionStorage.getItem(TOUR_KEY);
      if (isTourState(kept)) found = kept;
    }
    // Read from the browser after the first paint, so the page itself stays cacheable.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState(found);
  }, [page]);

  // The screens say what happened; the steps decide what that means.
  useEffect(() => {
    const onReport = (event: Event) => {
      const what = (event as CustomEvent<TourEvent>).detail;
      setState((now) => {
        if (!now) return now;
        const next = advance(now, what);
        if (next !== now) sessionStorage.setItem(TOUR_KEY, next);
        return next;
      });
    };
    window.addEventListener(TOUR_EVENT, onReport);
    return () => window.removeEventListener(TOUR_EVENT, onReport);
  }, []);

  // While the bar is up, the page makes room for it (see globals.css).
  useEffect(() => {
    if (!state) return;
    document.documentElement.dataset.tour = "1";
    return () => {
      delete document.documentElement.dataset.tour;
    };
  }, [state]);

  if (!state) return null;

  const leave = () => {
    sessionStorage.removeItem(TOUR_KEY);
    sessionStorage.removeItem(TOUR_ELDER_PATH_KEY);
    setState(null);
  };

  const familyPath = `/${["en", "hi", "te", "ta", "kn"].includes(lang) ? lang : "en"}/family`;
  const elderPath = () => sessionStorage.getItem(TOUR_ELDER_PATH_KEY) ?? `/en/call/${elderId}`;
  const goTo = (where: TourPage) => router.push(where === "family" ? familyPath : elderPath());

  const here = tourPage(state) === page;
  const line = tourLine(state, elderName);

  const act = () => {
    if (line.action === "finish") {
      leave();
      router.push("/");
      return;
    }
    const next = advance(state, "next");
    sessionStorage.setItem(TOUR_KEY, next);
    setState(next);
    if (tourPage(next) !== page) goTo(tourPage(next));
  };

  /** For anyone without a microphone: a recorded voice goes down the same path. */
  const useSample = async () => {
    setSample("sending");
    try {
      const voice = sampleVoiceFor(lang);
      const clip = await (await fetch(voice.src)).blob();
      const form = new FormData();
      form.append("audio", new File([clip], "sample.mp3", { type: "audio/mpeg" }));
      form.append("from", elderId);
      form.append("seconds", String(voice.seconds));
      form.append("lang", lang);
      const response = await fetch("/api/words", { method: "POST", body: form });
      if (!response.ok) throw new Error("not sent");
      setSample("idle");
      reportToTour("word-sent");
    } catch {
      setSample("failed");
    }
  };

  return (
    <aside
      lang="en"
      aria-label="One-minute guide"
      className="tour-bar toast-in fixed inset-x-0 bottom-0 z-40 px-3 pb-3 sm:px-5 sm:pb-5"
    >
      <div className="relative mx-auto flex w-full max-w-3xl flex-col gap-2.5 rounded-3xl bg-ink px-4 py-3.5 text-paper shadow-lift sm:flex-row sm:items-center sm:gap-5 sm:px-5 sm:py-4 sm:pr-16">
        <div className="min-w-0 flex-1 pr-9 sm:pr-0">
          <p className="flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.18em] text-marigold">
            Step {stepNumber(state)} of {TOUR_STEPS}
            <span aria-hidden="true" className="flex gap-1">
              {Array.from({ length: TOUR_STEPS }, (_, index) => (
                <span
                  key={index}
                  className={`h-1.5 w-5 rounded-full ${index < stepNumber(state) ? "bg-marigold" : "bg-paper/25"}`}
                />
              ))}
            </span>
          </p>
          <p aria-live="polite" className="mt-1.5 text-[0.95rem] leading-6 sm:text-[1.02rem] sm:leading-7">
            {here
              ? sample === "sending"
                ? "Sending a recorded voice down the same path…"
                : line.text
              : `This step is on ${tourPage(state) === "family" ? "the family page" : `${elderName}'s side`}.`}
          </p>
          {here && sample === "failed" ? (
            <p role="alert" className="mt-1 text-sm text-marigold">
              That did not go through. Please try the dial, or try once more.
            </p>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center empty:hidden">
          {!here ? (
            <GuideButton onClick={() => goTo(tourPage(state))}>Go there</GuideButton>
          ) : line.action ? (
            <GuideButton onClick={act}>{line.actionLabel}</GuideButton>
          ) : line.offersSample ? (
            <button
              type="button"
              onClick={useSample}
              disabled={sample === "sending"}
              className="w-full rounded-full border-[1.5px] border-paper/35 px-4 py-2.5 text-sm font-semibold text-paper transition-colors hover:border-paper/70 disabled:opacity-60 sm:w-auto"
            >
              No microphone? Use a recorded voice
            </button>
          ) : null}
        </div>

        <button
          type="button"
          onClick={leave}
          aria-label="Close the guide"
          className="absolute right-2 top-2 flex size-10 items-center justify-center rounded-full text-paper/70 transition-colors hover:bg-paper/10 hover:text-paper sm:right-3 sm:top-1/2 sm:-translate-y-1/2"
        >
          <CloseIcon size={18} />
        </button>
      </div>
    </aside>
  );
}

function GuideButton({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full rounded-full bg-marigold px-5 py-2.5 text-[0.95rem] font-semibold text-ink transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.98] sm:w-auto"
    >
      {children}
    </button>
  );
}
