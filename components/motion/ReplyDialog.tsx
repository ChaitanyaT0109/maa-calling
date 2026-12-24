"use client";

import { useEffect, useId, useState } from "react";
import { Cord } from "@/components/brand/Cord";
import { Avatar } from "@/components/family/Avatar";
import { Button } from "@/components/ui/Button";
import { CheckIcon, LetterIcon } from "@/components/ui/Icons";
import { nameIn, ownLang } from "@/lib/domain/display";
import type { Member } from "@/lib/domain/types";
import { getStrings, type UiLang } from "@/lib/i18n";
import { Modal } from "./Modal";

type Phase = "writing" | "sending" | "sent";

interface ReplyProps {
  onClose: () => void;
  you: Member;
  elder: Member;
  lang: UiLang;
}

/**
 * Send word home. You write the way you talk; the word is shown travelling
 * down the cord, and the last screen says when and how it will be heard.
 */
export function ReplyDialog({ open, ...props }: ReplyProps & { open: boolean }) {
  const titleId = useId();
  return (
    <Modal
      open={open}
      onClose={props.onClose}
      labelledBy={titleId}
      closeLabel={getStrings(props.lang).common.close}
    >
      {/* Mounted fresh on every open, so the box always starts empty. */}
      <Reply titleId={titleId} {...props} />
    </Modal>
  );
}

function Reply({
  titleId,
  onClose,
  you,
  elder,
  lang,
}: ReplyProps & { titleId: string }) {
  const [phase, setPhase] = useState<Phase>("writing");
  const [text, setText] = useState("");
  const t = getStrings(lang);
  const elderName = nameIn(elder, lang);
  // The language the elder will hear it in, named in the reader's language.
  const heardIn = t.languages[ownLang(elder)];

  useEffect(() => {
    if (phase !== "sending") return;
    const done = setTimeout(() => setPhase("sent"), 2400);
    return () => clearTimeout(done);
  }, [phase]);

  return (
    <>
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-marigold-deep">
        {t.reply.eyebrow}
      </p>

      {phase === "writing" ? (
        <div className="animate-rise">
          <h2
            id={titleId}
            className="mt-3 font-display text-2xl font-semibold tracking-tight"
          >
            {t.reply.title(elderName)}
          </h2>
          <p className="mt-2 text-[0.95rem] leading-7 text-ink-soft">
            {t.reply.hint(heardIn)}
          </p>
          <label htmlFor={`${titleId}-text`} className="sr-only">
            {t.reply.label(elderName)}
          </label>
          <textarea
            id={`${titleId}-text`}
            value={text}
            onChange={(event) => setText(event.target.value)}
            rows={4}
            maxLength={600}
            placeholder={t.reply.placeholder(elderName)}
            className="mt-4 w-full resize-none rounded-2xl border-[1.5px] border-line bg-paper/60 p-4 font-display text-lg leading-8 text-ink placeholder:text-ink-faint/70 focus:border-marigold focus:outline-none"
          />
          <div className="mt-4 flex items-center justify-between gap-3">
            <span className="text-sm tabular-nums text-ink-faint">
              {text.length} / 600
            </span>
            <Button
              variant="solid"
              size="lg"
              disabled={text.trim() === ""}
              onClick={() => setPhase("sending")}
            >
              <LetterIcon size={20} />
              {t.reply.send}
            </Button>
          </div>
        </div>
      ) : null}

      {phase === "sending" ? (
        <div className="animate-rise py-4">
          <div className="flex items-center gap-3">
            <Avatar member={you} size="md" label={nameIn(you, lang)} />
            <div className="min-w-0 flex-1">
              <Cord pulse pulseSeconds={2.2} className="text-kumkum" />
            </div>
            <Avatar member={elder} size="md" label={elderName} />
          </div>
          <h2
            id={titleId}
            aria-live="polite"
            className="mt-6 text-center font-display text-2xl font-semibold tracking-tight"
          >
            {t.reply.carrying(elder.place[lang])}
          </h2>
        </div>
      ) : null}

      {phase === "sent" ? (
        <div className="animate-rise py-2 text-center">
          <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-leaf-tint text-leaf">
            <CheckIcon size={30} />
          </span>
          <h2
            id={titleId}
            aria-live="polite"
            className="mt-5 font-display text-2xl font-semibold tracking-tight"
          >
            {t.reply.sent}
          </h2>
          <p className="mx-auto mt-2 max-w-sm text-[0.95rem] leading-7 text-ink-soft">
            {t.reply.willHear(elderName, heardIn)}
          </p>
          <blockquote className="mx-auto mt-5 max-w-sm rounded-2xl bg-paper-deep/70 p-4 text-left font-display text-lg italic leading-8">
            {text}
          </blockquote>
          <Button variant="outline" size="lg" className="mt-6" onClick={onClose}>
            {t.common.done}
          </Button>
        </div>
      ) : null}
    </>
  );
}
