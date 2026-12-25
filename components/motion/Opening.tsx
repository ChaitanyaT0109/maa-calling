"use client";

import { useEffect, useRef } from "react";
import { PhoneIcon } from "@/components/ui/Icons";

/** Session flag, read by the inline script in app/layout.tsx. */
const SEEN_KEY = "mc-opened";

/**
 * The opening. The phone rings with "Maa calling", the call is answered,
 * and the screen lifts away to show the page.
 *
 * The motion is all CSS (see "The opening" in app/globals.css), so it plays
 * before any script has loaded. This component only lets a tap or a key
 * answer early, and remembers that this visit has already seen it.
 */
export function Opening() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    const html = document.documentElement;
    if (!el || html.dataset.opened) return;

    const done = () => {
      html.dataset.opened = "1";
      document.body.style.removeProperty("--opening-wait");
      try {
        sessionStorage.setItem(SEEN_KEY, "1");
      } catch {
        // Private browsing can refuse storage; the opening then plays again.
      }
    };
    const answer = () => {
      el.classList.add("opening-skip");
      // Let the page underneath rise at once instead of waiting out the ring.
      document.body.style.setProperty("--opening-wait", "0ms");
    };
    const onEnd = (event: AnimationEvent) => {
      if (event.target === el && event.animationName === "opening-lift") done();
    };

    el.addEventListener("animationend", onEnd);
    el.addEventListener("pointerdown", answer);
    window.addEventListener("keydown", answer);
    // If the animation never reports back, do not leave the page covered.
    const failsafe = window.setTimeout(done, 6000);
    return () => {
      el.removeEventListener("animationend", onEnd);
      el.removeEventListener("pointerdown", answer);
      window.removeEventListener("keydown", answer);
      window.clearTimeout(failsafe);
    };
  }, []);

  return (
    <div ref={root} className="opening muggu-light" aria-hidden="true">
      <div className="flex flex-col items-center px-6 text-center">
        <div className="relative flex size-36 items-center justify-center">
          <span className="opening-ring absolute inset-2 rounded-full border-2 border-marigold" />
          <span className="opening-ring opening-ring-late absolute inset-2 rounded-full border-2 border-marigold" />
          <span
            lang="hi"
            className="opening-pop relative flex size-28 items-center justify-center rounded-full bg-paper font-display text-5xl font-semibold !leading-none text-leaf"
          >
            माँ
          </span>
        </div>
        <p className="opening-name mt-6 font-display text-6xl font-semibold tracking-tight sm:text-7xl">
          Maa
        </p>
        <p className="opening-status relative mt-3 h-8 w-64 text-xl text-paper/80">
          <span className="opening-status-ringing absolute inset-0">
            calling
            <span className="opening-dot">.</span>
            <span className="opening-dot">.</span>
            <span className="opening-dot">.</span>
          </span>
          <span className="opening-status-open absolute inset-0 font-medium text-marigold">
            The line is open
          </span>
        </p>
        <span className="opening-answer mt-10 flex size-16 items-center justify-center rounded-full bg-marigold text-ink">
          <PhoneIcon size={28} />
        </span>
        <p className="opening-status mt-4 text-xs font-semibold uppercase tracking-[0.22em] text-paper/70">
          Tap to answer
        </p>
      </div>
    </div>
  );
}
