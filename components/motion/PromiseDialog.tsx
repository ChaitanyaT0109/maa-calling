"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { announce } from "@/components/family/LiveWords";
import { Button } from "@/components/ui/Button";
import { nameIn } from "@/lib/domain/display";
import type { Member } from "@/lib/domain/types";
import { getStrings, speechLangFor, type UiLang } from "@/lib/i18n";
import { promiseSentence } from "@/lib/pipeline/promiseWord";
import { decideCallTime } from "@/lib/rules/callTime";
import { Modal } from "./Modal";

/** The times offered. The rules in lib/rules/callTime.ts still decide whether each can be promised. */
const TIMES = [
  { key: "morning", hour: 9, minute: 0, label: "9:00" },
  { key: "afternoon", hour: 13, minute: 0, label: "1:00" },
  { key: "evening", hour: 18, minute: 0, label: "6:00" },
  { key: "night", hour: 20, minute: 30, label: "8:30" },
] as const;
const DAYS = [0, 1, 2, 3, 4, 5, 6];
const DAY_MS = 24 * 60 * 60 * 1000;
const LOCALES: Record<UiLang, string> = { en: "en-IN", hi: "hi-IN", te: "te-IN", ta: "ta-IN", kn: "kn-IN" };

interface PromiseProps {
  open: boolean;
  onClose: () => void;
  you: Member;
  elder: Member;
  lang: UiLang;
  /** The word from her that this answers, when there is one. */
  wordId?: string;
}

/** Pick a day and a time, and promise the call. */
export function PromiseDialog(props: PromiseProps) {
  const titleId = useId();
  return (
    <Modal open={props.open} onClose={props.onClose} labelledBy={titleId} closeLabel={getStrings(props.lang).common.close}>
      <Picker {...props} titleId={titleId} />
    </Modal>
  );
}

function Picker({ onClose, you, elder, lang, wordId, titleId }: PromiseProps & { titleId: string }) {
  const router = useRouter();
  const t = getStrings(lang);
  const elderName = nameIn(elder, lang);
  // The moment the picker opened: what can be promised is measured from here.
  const [now] = useState(() => new Date());
  const fits = (day: number, time: (typeof TIMES)[number]) =>
    decideCallTime({ dayOffset: day, hour: time.hour, minute: time.minute }, now);

  // Start on the first evening that can still be promised.
  const [day, setDay] = useState(() => (fits(0, TIMES[2]).ok ? 0 : 1));
  const [timeKey, setTimeKey] = useState<(typeof TIMES)[number]["key"]>("evening");
  const [state, setState] = useState<"idle" | "booking" | "failed">("idle");
  const time = TIMES.find((item) => item.key === timeKey) ?? TIMES[2];
  const decision = fits(day, time);

  const dayLabel = (offset: number) =>
    offset === 0
      ? t.slip.today
      : offset === 1
        ? t.slip.tomorrow
        : new Intl.DateTimeFormat(LOCALES[lang], { weekday: "short", day: "numeric", timeZone: "Asia/Kolkata" }).format(
            new Date(now.getTime() + offset * DAY_MS),
          );

  const book = async () => {
    if (!decision.ok) return;
    setState("booking");
    try {
      const response = await fetch("/api/promises", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ toId: elder.id, dayOffset: day, hour: time.hour, minute: time.minute, wordId, lang }),
      });
      if (!response.ok) throw new Error("not booked");
      announce(t.slip.booked(elderName));
      router.refresh();
      onClose();
    } catch {
      setState("failed");
    }
  };

  const chip = (on: boolean, can: boolean) =>
    `min-h-11 rounded-full border-[1.5px] px-4 text-[0.95rem] font-semibold transition-colors ${
      on
        ? "border-ink bg-ink text-paper"
        : can
          ? "border-ink/20 bg-card text-ink hover:border-ink/45"
          : "border-line bg-paper-deep/50 text-ink-faint line-through"
    }`;

  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-marigold-deep">{t.slip.promise}</p>
      <h2 id={titleId} className="mt-2 pr-10 font-display text-2xl font-semibold !leading-snug tracking-tight sm:text-3xl">
        {t.slip.pickTitle(elderName)}
      </h2>

      <fieldset className="mt-5">
        <legend className="text-sm font-semibold text-ink-soft">{t.slip.day}</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {DAYS.map((offset) => {
            // A day can be picked if any of its times can still be promised.
            const can = TIMES.some((item) => fits(offset, item).ok);
            return (
              <button
                key={offset}
                type="button"
                disabled={!can}
                aria-pressed={day === offset}
                onClick={() => setDay(offset)}
                className={chip(day === offset, can)}
              >
                {dayLabel(offset)}
              </button>
            );
          })}
        </div>
      </fieldset>

      <fieldset className="mt-4">
        <legend className="text-sm font-semibold text-ink-soft">{t.slip.time}</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {TIMES.map((item) => {
            const can = fits(day, item).ok;
            return (
              <button
                key={item.key}
                type="button"
                disabled={!can}
                aria-pressed={timeKey === item.key}
                onClick={() => setTimeKey(item.key)}
                className={chip(timeKey === item.key, can)}
              >
                {t.slip.times[item.key]}, {item.label}
              </button>
            );
          })}
        </div>
      </fieldset>

      <p aria-live="polite" className="mt-4 min-h-12 rounded-2xl bg-paper-deep/70 px-4 py-3 text-sm leading-6 text-ink-soft">
        {decision.ok
          ? t.slip.willBeTold(elderName, promiseSentence(lang, decision.readback, you.gender), t.languages[speechLangFor(elder.lang)])
          : t.slip.failed}
      </p>
      {state === "failed" ? (
        <p role="alert" className="mt-2 text-sm font-semibold text-kumkum-deep">
          {t.slip.failed}
        </p>
      ) : null}

      <div className="mt-5 flex flex-col gap-2 sm:flex-row">
        <Button variant="solid" size="lg" className="sm:flex-1" disabled={!decision.ok || state === "booking"} onClick={book}>
          {state === "booking" ? t.slip.booking : t.slip.book}
        </Button>
        <Button variant="quiet" size="lg" onClick={onClose}>
          {t.slip.notNow}
        </Button>
      </div>
    </div>
  );
}
