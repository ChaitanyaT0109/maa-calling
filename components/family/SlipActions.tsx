"use client";

import { useState } from "react";
import { ConnectDialog } from "@/components/motion/ConnectDialog";
import { PromiseDialog } from "@/components/motion/PromiseDialog";
import { Button } from "@/components/ui/Button";
import { ClockIcon, PhoneIcon } from "@/components/ui/Icons";
import { nameIn } from "@/lib/domain/display";
import type { Member, SlipStatus } from "@/lib/domain/types";
import { getStrings, type UiLang } from "@/lib/i18n";

/**
 * What can be done with a slip. One that is open goes into your calendar; one
 * that is due is called; one that was missed is booked again. A kept slip
 * needs nothing more.
 */
export function SlipActions({
  slipId,
  status,
  you,
  elder,
  lang,
  sample,
}: {
  slipId: string;
  status: SlipStatus;
  you: Member;
  elder: Member;
  lang: UiLang;
  sample: boolean;
}) {
  const t = getStrings(lang);
  const [open, setOpen] = useState<"call" | "again" | null>(null);
  const elderName = nameIn(elder, lang);

  if (status === "kept") return null;
  return (
    <>
      {status === "due" ? (
        <Button variant="call" size="lg" className="w-full" onClick={() => setOpen("call")}>
          <PhoneIcon size={20} />
          {t.card.call(elderName)}
        </Button>
      ) : null}
      {status === "open" ? (
        <a
          href={`/api/promises/${encodeURIComponent(slipId)}/calendar`}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full border-[1.5px] border-ink/20 bg-card/70 px-5 text-[0.95rem] font-semibold text-ink transition-colors hover:border-ink/45 hover:bg-card"
        >
          <ClockIcon size={18} />
          {t.slip.calendar}
        </a>
      ) : null}
      {status === "missed" ? (
        <Button variant="outline" size="lg" className="w-full" onClick={() => setOpen("again")}>
          {t.slip.again}
        </Button>
      ) : null}
      <ConnectDialog open={open === "call"} onClose={() => setOpen(null)} you={you} elder={elder} lang={lang} sample={sample} />
      <PromiseDialog open={open === "again"} onClose={() => setOpen(null)} you={you} elder={elder} lang={lang} />
    </>
  );
}
