"use client";

import { useEffect, useRef, useState } from "react";
import { CheckIcon, LetterIcon } from "@/components/ui/Icons";
import { reportToTour } from "@/lib/tour/report";

interface Reply {
  id: string;
  /** What her family wrote, in her language. */
  spoken: string;
  /** Language tag of that text, for the right font. */
  tag: string;
}

interface Copy {
  title: string;
  listen: string;
  heard: string;
}

const CHECK_EVERY_MS = 6000;

/**
 * Word her family has sent back, on her own screen.
 *
 * Each reply is shown in her language with one large button. Pressing it
 * plays the reply read aloud; when it has played to the end it is marked as
 * heard. If the reading cannot be played, the words are still there to be
 * read, and the button marks it as heard instead. Her screen checks for new
 * replies every few seconds, so one sent while she is looking simply appears.
 */
export function FamilyReplies({ elderId, copy }: { elderId: string; copy: Copy }) {
  const [replies, setReplies] = useState<Reply[]>([]);
  const [heard, setHeard] = useState<string[]>([]);
  const [playing, setPlaying] = useState<string | null>(null);
  /** Replies whose reading would not play. */
  const [silent, setSilent] = useState<string[]>([]);
  const players = useRef<Record<string, HTMLAudioElement | null>>({});

  // Leaving the page stops whatever was being read aloud.
  useEffect(() => {
    const all = players.current;
    return () => {
      Object.values(all).forEach((player) => player?.pause());
    };
  }, []);
  const busy = useRef(false);

  useEffect(() => {
    busy.current = playing !== null;
  }, [playing]);

  useEffect(() => {
    let stopped = false;
    const check = async () => {
      // Nothing is swapped under her while a reply is playing.
      if (document.hidden || busy.current) return;
      try {
        const response = await fetch(`/api/replies?to=${encodeURIComponent(elderId)}`, {
          cache: "no-store",
        });
        if (!response.ok || stopped) return;
        const { replies: waiting } = (await response.json()) as { replies: Reply[] };
        // Ones she has just heard stay on screen until she leaves the page.
        setReplies((shown) => {
          const kept = shown.filter((reply) => !waiting.some((next) => next.id === reply.id));
          return [...kept, ...waiting];
        });
      } catch {
        // Offline for a moment; the next check will catch up.
      }
    };
    void check();
    const timer = window.setInterval(check, CHECK_EVERY_MS);
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, [elderId]);

  const markHeard = (id: string) => {
    setHeard((ids) => (ids.includes(id) ? ids : [...ids, id]));
    reportToTour("reply-heard");
    void fetch(`/api/replies/${encodeURIComponent(id)}/heard`, { method: "POST" }).catch(() => {
      // It will still be waiting next time, which is the safe way to fail.
    });
  };

  const press = (reply: Reply) => {
    const player = players.current[reply.id];
    if (!player || silent.includes(reply.id)) return markHeard(reply.id);
    if (playing === reply.id) {
      player.pause();
      return;
    }
    // One voice at a time.
    Object.values(players.current).forEach((other) => other?.pause());
    void player.play().catch(() => setPlaying(null));
  };

  if (replies.length === 0) return null;

  return (
    <ul className="mb-8 w-full max-w-xl space-y-4" aria-live="polite">
      {replies.map((reply) => {
        const done = heard.includes(reply.id);
        const active = playing === reply.id;
        return (
          <li
            key={reply.id}
            className="letter-arrive rounded-card border border-line bg-card p-5 shadow-card sm:p-6"
          >
            <p className="flex items-center gap-2.5 text-lg font-semibold text-marigold-deep">
              <LetterIcon size={22} />
              {copy.title}
            </p>
            <p
              lang={reply.tag}
              className="mt-3 font-display text-2xl font-medium !leading-[1.6] text-ink sm:text-[1.7rem]"
            >
              {reply.spoken}
            </p>
            <button
              type="button"
              onClick={() => press(reply)}
              disabled={done && silent.includes(reply.id)}
              className={`mt-5 flex w-full items-center justify-center gap-3 rounded-full px-6 py-4 text-2xl font-semibold transition-transform duration-200 active:scale-[0.98] ${
                done ? "bg-leaf-tint text-leaf" : "bg-leaf text-paper shadow-lift"
              }`}
            >
              {done ? <CheckIcon size={26} /> : <PlayMark active={active} />}
              {done ? copy.heard : copy.listen}
            </button>
            <audio
              ref={(element) => {
                players.current[reply.id] = element;
              }}
              src={`/api/replies/${encodeURIComponent(reply.id)}/audio`}
              preload="none"
              onPlay={() => setPlaying(reply.id)}
              onPause={() => setPlaying((id) => (id === reply.id ? null : id))}
              onEnded={() => {
                setPlaying(null);
                markHeard(reply.id);
              }}
              onError={() => {
                setPlaying((id) => (id === reply.id ? null : id));
                setSilent((ids) => (ids.includes(reply.id) ? ids : [...ids, reply.id]));
              }}
            />
          </li>
        );
      })}
    </ul>
  );
}

/** A play triangle, or two bars while the reply is being read. */
function PlayMark({ active }: { active: boolean }) {
  return (
    <svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="currentColor">
      {active ? (
        <>
          <rect x="6" y="5" width="4.5" height="14" rx="1.2" />
          <rect x="13.5" y="5" width="4.5" height="14" rx="1.2" />
        </>
      ) : (
        <path d="M8 5.2v13.6a1 1 0 0 0 1.5.86l11-6.8a1 1 0 0 0 0-1.72l-11-6.8A1 1 0 0 0 8 5.2Z" />
      )}
    </svg>
  );
}
