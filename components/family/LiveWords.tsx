"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { DialMark } from "@/components/brand/DialMark";

const CHECK_EVERY_MS = 4000;
const SHOW_FOR_MS = 6000;
const NOTE_EVENT = "maa:note";

/** Show a short note at the bottom of the family page, from anywhere on it. */
export function announce(text: string): void {
  window.dispatchEvent(new CustomEvent<string>(NOTE_EVENT, { detail: text }));
}

/**
 * Keeps an open family page current. Every few seconds it asks whether a new
 * word has come in; when one has, it says so and reloads the page's data, and
 * the new card drops in like a letter.
 */
export function LiveWords({
  latestId,
  arrived,
  waiting = [],
}: {
  /** Replies this page shows as still on their way to her. */
  waiting?: string[];
  /** The newest word this page already shows. */
  latestId: string | null;
  /** "Amma just left word.", keyed by who it is from. */
  arrived: Record<string, string>;
}) {
  const router = useRouter();
  const known = useRef(latestId);
  const waitingKey = waiting.join(",");
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    known.current = latestId;
  }, [latestId]);

  useEffect(() => {
    let stopped = false;
    const check = async () => {
      if (document.hidden) return;
      try {
        const asking = waitingKey ? `?heard=${waitingKey}` : "";
        const response = await fetch(`/api/words${asking}`, { cache: "no-store" });
        if (!response.ok) return;
        const { latest, heard } = (await response.json()) as {
          latest: { id: string; fromId: string } | null;
          heard?: string[];
        };
        if (stopped) return;
        // She has pressed Listen: the page now says so, with the time.
        if (heard && heard.length > 0) router.refresh();
        if (!latest || latest.id === known.current) return;
        known.current = latest.id;
        setNote(arrived[latest.fromId] ?? null);
        router.refresh();
      } catch {
        // Offline for a moment; the next check will catch up.
      }
    };
    const timer = window.setInterval(check, CHECK_EVERY_MS);
    const onNote = (event: Event) => setNote((event as CustomEvent<string>).detail);
    window.addEventListener(NOTE_EVENT, onNote);
    return () => {
      stopped = true;
      window.clearInterval(timer);
      window.removeEventListener(NOTE_EVENT, onNote);
    };
  }, [arrived, router, waitingKey]);

  useEffect(() => {
    if (!note) return;
    const hide = window.setTimeout(() => setNote(null), SHOW_FOR_MS);
    return () => window.clearTimeout(hide);
  }, [note]);

  if (!note) return null;
  return (
    <div
      key={note}
      role="status"
      aria-live="polite"
      className="toast flex max-w-[calc(100vw-2rem)] items-center gap-3 rounded-full bg-leaf py-3 pl-3.5 pr-6 text-[0.95rem] font-medium text-paper shadow-lift"
    >
      <DialMark size={28} className="shrink-0 text-marigold" holeColor="var(--color-leaf)" />
      {note}
    </div>
  );
}
