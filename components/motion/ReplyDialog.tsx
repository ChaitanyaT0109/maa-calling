"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { Cord } from "@/components/brand/Cord";
import { Avatar } from "@/components/family/Avatar";
import { Button } from "@/components/ui/Button";
import { CheckIcon, LetterIcon, PhoneIcon, ShieldIcon } from "@/components/ui/Icons";
import { nameIn } from "@/lib/domain/display";
import type { Member } from "@/lib/domain/types";
import { getStrings, speechInfo, type SpeechLang, type UiLang } from "@/lib/i18n";
import type { HeldFor, Screening } from "@/lib/rules/scam";
import { reportToTour } from "@/lib/tour/report";
import { DictateButton } from "./DictateButton";
import { Modal } from "./Modal";

type Phase = "writing" | "sending" | "sent" | "held";

/** Why word was held back, as the route reports it. */
type Held = { why: HeldFor; by: Extract<Screening, { held: true }>["by"] };

interface ReplyProps {
  onClose: () => void;
  you: Member;
  elder: Member;
  lang: UiLang;
  /** The language the elder will hear it in: the one she last spoke. */
  into: SpeechLang;
  /** Words the box opens with, for the writer to change or send. */
  startWith?: string;
  /** Opens the call instead. Offered when word is held back, where the page has a call to offer. */
  onCall?: () => void;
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
  into,
  startWith = "",
  onCall,
}: ReplyProps & { titleId: string }) {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("writing");
  const [text, setText] = useState(startWith);
  const [held, setHeld] = useState<Held | null>(null);
  const [spoken, setSpoken] = useState("");
  const [failed, setFailed] = useState(false);
  /** The text in the box came from speech, tidied by Dictate. */
  const [dictated, setDictated] = useState(false);
  const open = useRef(true);
  const t = getStrings(lang);
  const elderName = nameIn(elder, lang);
  // The language the elder will hear it in, named in the reader's language.
  const heardIn = t.languages[into];

  // Set on every mount: in development React mounts, unmounts and mounts
  // again, and the flag has to end up true.
  useEffect(() => {
    open.current = true;
    return () => {
      open.current = false;
    };
  }, []);

  /** Mayura puts it into her everyday language while the word travels. */
  const send = async () => {
    setFailed(false);
    setPhase("sending");
    const travel = new Promise((resolve) => setTimeout(resolve, 2400));
    // A word that is held back is said so at once, with just time for the eye to follow.
    const glance = new Promise((resolve) => setTimeout(resolve, 700));
    try {
      const response = await fetch("/api/replies", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ toId: elder.id, text, lang, into }),
      });
      if (response.status === 422) {
        const body = (await response.json().catch(() => null)) as { error?: string; why?: string; by?: string } | null;
        if (body?.error === "held") {
          await glance;
          if (!open.current) return;
          setHeld({
            why: body.why && body.why in t.held.why ? (body.why as HeldFor) : "secret",
            by: body.by === "rule" || body.by === "prism" ? body.by : "caution",
          });
          setPhase("held");
          return;
        }
      }
      await travel;
      if (!open.current) return;
      if (!response.ok) throw new Error("not sent");
      const { reply } = (await response.json()) as { reply: { spoken: string } };
      setSpoken(reply.spoken);
      setPhase("sent");
      reportToTour("reply-sent");
      // The page behind now shows this word as on its way to her.
      router.refresh();
    } catch {
      if (!open.current) return;
      setFailed(true);
      setPhase("writing");
    }
  };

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
          {failed ? (
            <p role="alert" className="mt-3 text-sm font-medium text-kumkum-deep">
              {t.reply.failed}
            </p>
          ) : null}
          <div className="mt-3 flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
            <DictateButton
              lang={lang}
              copy={{
                speak: t.reply.speak,
                stop: t.reply.stopSpeaking,
                tidying: t.reply.tidying,
                micBlocked: t.reply.micBlocked,
                notHeard: t.reply.notHeard,
                failed: t.reply.failed,
              }}
              onText={(tidy) => {
                setText(tidy.slice(0, 600));
                setDictated(true);
              }}
            />
            {dictated ? (
              <p className="max-w-[16rem] pt-2.5 text-sm text-leaf">{t.reply.dictated}</p>
            ) : null}
          </div>
          <div className="mt-1 flex items-center justify-between gap-3">
            <span className="text-sm tabular-nums text-ink-faint">
              {text.length} / 600
            </span>
            <Button
              variant="solid"
              size="lg"
              disabled={text.trim() === ""}
              onClick={send}
            >
              <LetterIcon size={20} />
              {t.reply.send}
            </Button>
          </div>
        </div>
      ) : null}

      {phase === "held" && held ? (
        <div className="animate-rise">
          <h2 id={titleId} className="mt-3 font-display text-2xl font-semibold tracking-tight">
            {t.reply.title(elderName)}
          </h2>
          <p className="mt-4 rounded-2xl bg-paper-deep/70 p-4 font-display text-lg leading-8 text-ink-soft">{text}</p>
          <div role="alert" className="mt-4 rounded-2xl border border-kumkum/25 bg-kumkum-tint/70 p-4">
            <p className="flex items-center gap-2 font-semibold text-kumkum-deep">
              <ShieldIcon size={20} />
              {t.held.title}
            </p>
            <p className="mt-2 leading-7 text-ink">
              {t.held.why[held.why]} {t.held.rule(elderName)}
            </p>
            <p className="mt-2 leading-7 text-ink-soft">{t.held.instead(elderName)}</p>
            {/* Which part of the check held it, and that nothing went further. */}
            <p className="mt-2 text-xs leading-5 text-ink-faint">
              {t.held.by[held.by]} {t.held.nothing}
            </p>
          </div>
          <div className="mt-5 flex flex-col gap-2">
            {onCall ? (
              <Button variant="call" size="lg" onClick={onCall}>
                <PhoneIcon size={20} />
                {t.card.call(elderName)}
              </Button>
            ) : null}
            <Button
              variant={onCall ? "quiet" : "outline"}
              size="lg"
              onClick={() => {
                setHeld(null);
                setPhase("writing");
              }}
            >
              {t.held.change}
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
          <figure className="mx-auto mt-5 max-w-sm rounded-2xl bg-paper-deep/70 p-4 text-left">
            <figcaption className="text-xs font-semibold uppercase tracking-[0.16em] text-ink-faint">
              {t.reply.heardAs(heardIn)}
            </figcaption>
            <blockquote
              lang={speechInfo(into).tag}
              className="mt-2 font-display text-lg font-medium leading-8 text-ink"
            >
              {spoken}
            </blockquote>
            <p className="mt-3 border-l-[3px] border-marigold/70 pl-3 font-display text-[0.95rem] italic leading-7 text-ink-soft">
              {text}
            </p>
          </figure>
          <Button variant="outline" size="lg" className="mt-6" onClick={onClose}>
            {t.common.done}
          </Button>
        </div>
      ) : null}
    </>
  );
}
