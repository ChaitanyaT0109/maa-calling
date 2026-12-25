"use client";

import { useState } from "react";
import { CheckIcon, CopyIcon, LetterIcon } from "@/components/ui/Icons";

export interface LinkLabels {
  whatsapp: string;
  copy: string;
  copied: string;
  note: string;
}

/**
 * A link that has just been made, ready to send. It is shown this once: the
 * site keeps only a fingerprint of it, so it cannot show it again.
 */
export function LinkOut({
  link,
  message,
  labels,
  wide = false,
}: {
  link: string;
  message: string;
  labels: LinkLabels;
  /** Room for the two buttons side by side. A person's card is too narrow for that. */
  wide?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      // No clipboard here: the link is on screen to be copied by hand.
    }
  };
  return (
    <div className="animate-rise">
      <div className={`flex flex-col gap-2 ${wide ? "sm:flex-row" : ""}`}>
        <a
          href={`https://wa.me/?text=${encodeURIComponent(message)}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-leaf px-5 text-[0.95rem] font-semibold text-paper transition-colors hover:bg-leaf-soft"
        >
          <LetterIcon size={18} />
          {labels.whatsapp}
        </a>
        <button
          type="button"
          onClick={copy}
          className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full border-[1.5px] border-ink/20 bg-card px-5 text-[0.95rem] font-semibold text-ink transition-colors hover:border-ink/45"
        >
          {copied ? <CheckIcon size={18} /> : <CopyIcon size={18} />}
          <span aria-live="polite">{copied ? labels.copied : labels.copy}</span>
        </button>
      </div>
      <p className="mt-2 break-all rounded-xl bg-paper-deep/70 px-3 py-2 font-mono text-xs leading-5 text-ink-soft">{link}</p>
      <p className="mt-2 text-xs leading-5 text-ink-faint">{labels.note}</p>
    </div>
  );
}
