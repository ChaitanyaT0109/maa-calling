"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { PromiseDialog } from "@/components/motion/PromiseDialog";
import { CheckIcon, ClockIcon } from "@/components/ui/Icons";
import { nameIn } from "@/lib/domain/display";
import type { Member, Word } from "@/lib/domain/types";
import { getStrings, type UiLang } from "@/lib/i18n";
import { announce } from "./LiveWords";

/** She should have at least this long before a time she asked for can still be promised with one press. */
const LEAD_MS = 16 * 60 * 1000;

const shape =
  "inline-flex min-h-16 w-full items-center justify-center gap-2.5 rounded-full px-7 py-3 text-center text-lg font-semibold leading-snug transition-[transform,background-color,border-color] duration-200 hover:-translate-y-0.5 active:translate-y-0 disabled:pointer-events-none disabled:opacity-60";

/**
 * Promise a call. When she asked for a time, one press promises that time.
 * When she did not, it opens a small picker. Once a call to her is promised,
 * it says so instead.
 */
export function PromiseButton({
  word,
  elder,
  you,
  lang,
  promised,
}: {
  word?: Word;
  elder: Member;
  you: Member;
  lang: UiLang;
  /** The time already promised to her, worded for the reader, when there is one. */
  promised?: string;
}) {
  const router = useRouter();
  const t = getStrings(lang);
  const [picking, setPicking] = useState(false);
  const [state, setState] = useState<"idle" | "booking" | "failed">("idle");
  // Measured once, when the card is drawn in the browser.
  const [seenAt] = useState(() => Date.now());

  if (promised) {
    return (
      <p className="flex min-h-12 items-center justify-center gap-2 rounded-full bg-leaf-tint px-5 py-2.5 text-center text-[0.95rem] font-semibold text-leaf">
        <CheckIcon size={18} className="shrink-0" />
        {t.slip.promised(promised)}
      </p>
    );
  }

  const asked =
    word?.bestTimeAt && word.bestTime && new Date(word.bestTimeAt).getTime() - seenAt > LEAD_MS
      ? { at: word.bestTimeAt, label: word.bestTime[lang] }
      : null;

  const promiseAskedTime = async () => {
    if (!asked) return;
    setState("booking");
    try {
      const response = await fetch("/api/promises", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ toId: elder.id, at: asked.at, wordId: word?.id, lang }),
      });
      if (!response.ok) throw new Error("not booked");
      announce(t.slip.booked(nameIn(elder, lang)));
      router.refresh();
    } catch {
      setState("failed");
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={asked ? promiseAskedTime : () => setPicking(true)}
        disabled={state === "booking"}
        className={`${shape} bg-ink text-paper shadow-[0_10px_24px_-12px_rgb(42_33_27/0.6)] hover:bg-[#3a2f27]`}
      >
        <ClockIcon size={21} className="shrink-0" />
        {state === "booking" ? t.slip.booking : asked ? t.slip.illCall(asked.label) : t.slip.promise}
      </button>
      {state === "failed" ? (
        <p role="alert" className="mt-2 text-center text-sm font-semibold text-kumkum-deep">
          {t.slip.failed}
        </p>
      ) : null}
      <PromiseDialog open={picking} onClose={() => setPicking(false)} you={you} elder={elder} lang={lang} wordId={word?.id} />
    </>
  );
}
