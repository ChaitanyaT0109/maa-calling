"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { Cord } from "@/components/brand/Cord";
import { Avatar } from "@/components/family/Avatar";
import { announce } from "@/components/family/LiveWords";
import { Button } from "@/components/ui/Button";
import { CheckIcon, PhoneIcon } from "@/components/ui/Icons";
import { nameIn } from "@/lib/domain/display";
import type { Member, Word } from "@/lib/domain/types";
import { showPhone } from "@/lib/family/phone";
import { getStrings, type UiLang } from "@/lib/i18n";
import { Modal } from "./Modal";

type Phase = "finding" | "joining" | "open" | "ringing";

interface ConnectProps {
  onClose: () => void;
  you: Member;
  elder: Member;
  word?: Word;
  lang: UiLang;
  /** The made-up family has no number to dial, and says so. */
  sample?: boolean;
}

/**
 * The moment the product exists for, shown as the operator plugging in a cord.
 * The line is found, the two places are joined, and then the operator steps
 * aside: the last screen says plainly that the call is between two people.
 */
export function ConnectDialog({
  open,
  ...props
}: ConnectProps & { open: boolean }) {
  const titleId = useId();
  return (
    <Modal
      open={open}
      onClose={props.onClose}
      labelledBy={titleId}
      closeLabel={getStrings(props.lang).common.close}
    >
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
  lang,
  sample = true,
}: ConnectProps & { titleId: string }) {
  const [phase, setPhase] = useState<Phase>("finding");
  const [saving, setSaving] = useState(false);
  const router = useRouter();
  const t = getStrings(lang);
  // The sample family has no number; a real one rings hers when the family has given it.
  const dial = sample ? undefined : elder.phone;
  const elderName = nameIn(elder, lang);

  /** Count the call: this is the number the whole app exists to move. */
  const counted = async (minutes: number) => {
    setSaving(true);
    try {
      const response = await fetch("/api/calls", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ withId: elder.id, minutes }),
      });
      if (response.ok) {
        announce(t.family.callCounted(elderName));
        router.refresh();
      }
    } catch {
      // The call still happened; it can be counted again later.
    }
    onClose();
  };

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
    finding: t.connect.finding(elderName, elder.place[lang]),
    joining: t.connect.joining(you.place[lang], elder.place[lang]),
    open: t.connect.open,
    ringing: t.connect.ringing(elderName),
  };

  return (
    <>
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-marigold-deep">
        {t.connect.eyebrow}
      </p>

      <div className="mt-6 flex items-center gap-3">
        <div className="flex w-20 shrink-0 flex-col items-center gap-2 text-center">
          <Avatar member={you} size="lg" label={nameIn(you, lang)} />
          <span className="text-sm font-semibold">{t.common.you}</span>
          <span className="text-xs text-ink-faint">{you.place[lang]}</span>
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
            label={elderName}
            className="text-kumkum"
          />
          <span className="text-sm font-semibold">{elderName}</span>
          <span className="text-xs text-ink-faint">{elder.place[lang]}</span>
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
                {t.connect.ask}
              </p>
              <ul className="mt-2 space-y-1.5">
                {word.askAbout.map((item) => (
                  <li key={item.text.en} className="flex gap-2.5 text-[0.95rem]">
                    <span
                      aria-hidden="true"
                      className="mt-2 size-1.5 shrink-0 rounded-full bg-marigold"
                    />
                    {item.text[lang]}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {dial ? (
            // Her own number: on a phone this opens the dialler, and the operator steps aside.
            <a
              href={`tel:${dial}`}
              onClick={() => setPhase("ringing")}
              className="mt-5 inline-flex h-16 w-full items-center justify-center gap-2.5 rounded-full bg-kumkum px-9 text-lg font-semibold text-white shadow-[0_10px_24px_-10px_rgb(191_53_32/0.7)] transition-[transform,background-color] duration-200 hover:-translate-y-0.5 hover:bg-kumkum-deep"
            >
              <PhoneIcon size={22} />
              {t.connect.ring(elderName)}
            </a>
          ) : (
            <Button
              variant="call"
              size="xl"
              className="mt-5 w-full"
              onClick={() => setPhase("ringing")}
            >
              <PhoneIcon size={22} />
              {t.connect.ring(elderName)}
            </Button>
          )}
        </div>
      ) : null}

      {phase === "ringing" ? (
        <div className="mt-4 animate-rise text-center">
          <p className="mx-auto max-w-sm text-[0.95rem] leading-7 text-ink-soft">
            {t.connect.stepped}
          </p>
          <p className="mx-auto mt-3 max-w-sm rounded-2xl bg-paper-deep/70 px-4 py-2.5 text-sm leading-6 text-ink-soft">
            {sample ? t.connect.sample : dial ? t.connect.rings(showPhone(dial)) : t.connect.ownPhone}
          </p>
          <p className="mt-5 text-sm font-semibold text-ink">{t.connect.howLong}</p>
          <div className="mt-3 flex flex-wrap justify-center gap-2.5">
            {[5, 15, 30].map((minutes) => (
              <Button
                key={minutes}
                variant="outline"
                size="lg"
                disabled={saving}
                onClick={() => counted(minutes)}
              >
                <CheckIcon size={18} />
                {t.connect.minutes(minutes)}
              </Button>
            ))}
          </div>
        </div>
      ) : null}

      {phase === "finding" || phase === "joining" ? (
        <p className="mt-3 text-center text-sm text-ink-faint">
          {t.connect.wait}
        </p>
      ) : null}
    </>
  );
}
