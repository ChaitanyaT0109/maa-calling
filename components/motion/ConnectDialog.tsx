"use client";

import { useEffect, useId, useState } from "react";
import { Cord } from "@/components/brand/Cord";
import { Avatar } from "@/components/family/Avatar";
import { Button } from "@/components/ui/Button";
import { CheckIcon, PhoneIcon } from "@/components/ui/Icons";
import type { Member, Word } from "@/lib/domain/types";
import { Modal } from "./Modal";

type Phase = "finding" | "joining" | "open" | "ringing";

interface ConnectProps {
  onClose: () => void;
  you: Member;
  elder: Member;
  word?: Word;
}

/**
 * The moment the product exists for, shown as the operator plugging in a cord.
 * The line is found, the two places are joined, and then Trunk Call steps
 * aside: the last screen says plainly that the call is between two people.
 */
export function ConnectDialog({
  open,
  ...props
}: ConnectProps & { open: boolean }) {
  const titleId = useId();
  return (
    <Modal open={open} onClose={props.onClose} labelledBy={titleId}>
      {/* Mounted fresh on every open, so the sequence always starts over. */}
      <Connecting titleId={titleId} {...props} />
    </Modal>
  );
}

function Connecting({
  titleId,
  onClose,
  you,
  elder,
  word,
}: ConnectProps & { titleId: string }) {
  const [phase, setPhase] = useState<Phase>("finding");

  useEffect(() => {
    const toJoining = setTimeout(() => setPhase("joining"), 1100);
    const toOpen = setTimeout(() => setPhase("open"), 3000);
    return () => {
      clearTimeout(toJoining);
      clearTimeout(toOpen);
    };
  }, []);

  const joined = phase === "open" || phase === "ringing";

  const status: Record<Phase, string> = {
    finding: `Finding ${elder.name}'s line in ${elder.place}`,
    joining: `Joining ${you.place} to ${elder.place}`,
    open: "The line is open.",
    ringing: `Ringing ${elder.name}`,
  };

  return (
    <>
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-marigold-deep">
        Trunk call booking
      </p>

      <div className="mt-6 flex items-center gap-3">
        <div className="flex w-20 shrink-0 flex-col items-center gap-2 text-center">
          <Avatar member={you} size="lg" />
          <span className="text-sm font-semibold">You</span>
          <span className="text-xs text-ink-faint">{you.place}</span>
        </div>

        <div className="relative min-w-0 flex-1 pb-9">
          {phase === "finding" ? (
            <div className="flex h-12 items-center justify-center gap-2.5">
              {[0, 1, 2, 3, 4].map((dot) => (
                <span
                  key={dot}
                  className="size-2 animate-wave rounded-full bg-ink/30"
                  style={{ animationDelay: `${dot * 130}ms` }}
                />
              ))}
            </div>
          ) : (
            <Cord
              key={joined ? "joined" : "joining"}
              draw={!joined}
              pulse={joined}
              className={`transition-colors duration-700 ${joined ? "text-leaf-soft" : "text-kumkum"}`}
            />
          )}
        </div>

        <div className="flex w-20 shrink-0 flex-col items-center gap-2 text-center">
          <Avatar
            member={elder}
            size="lg"
            pulse={phase === "ringing"}
            className="text-kumkum"
          />
          <span className="text-sm font-semibold">{elder.name}</span>
          <span className="text-xs text-ink-faint">{elder.place}</span>
        </div>
      </div>

      <h2
        id={titleId}
        aria-live="polite"
        key={phase}
        className="animate-rise text-center font-display text-2xl font-semibold tracking-tight"
      >
        {status[phase]}
      </h2>

      {phase === "open" ? (
        <div className="mt-6 animate-rise">
          {word ? (
            <div className="rounded-2xl bg-paper-deep/70 p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-ink-faint">
                Ask her about
              </p>
              <ul className="mt-2 space-y-1.5">
                {word.askAbout.map((item) => (
                  <li key={item.text} className="flex gap-2.5 text-[0.95rem]">
                    <span
                      aria-hidden="true"
                      className="mt-2 size-1.5 shrink-0 rounded-full bg-marigold"
                    />
                    {item.text}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <Button
            variant="call"
            size="xl"
            className="mt-5 w-full"
            onClick={() => setPhase("ringing")}
          >
            <PhoneIcon size={22} />
            Ring {elder.name} now
          </Button>
        </div>
      ) : null}

      {phase === "ringing" ? (
        <div className="mt-4 animate-rise text-center">
          <p className="mx-auto max-w-sm text-[0.95rem] leading-7 text-ink-soft">
            Trunk Call has stepped off the line. This call is just the two of
            you.
          </p>
          <Button variant="outline" size="lg" className="mt-5" onClick={onClose}>
            <CheckIcon size={20} />
            We spoke. Mark it done
          </Button>
        </div>
      ) : null}

      {phase === "finding" || phase === "joining" ? (
        <p className="mt-3 text-center text-sm text-ink-faint">
          One moment. The operator is plugging you in.
        </p>
      ) : null}
    </>
  );
}
