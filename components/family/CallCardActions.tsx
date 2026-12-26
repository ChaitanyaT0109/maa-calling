"use client";

import { useState } from "react";
import { ConnectDialog } from "@/components/motion/ConnectDialog";
import { ReplyDialog } from "@/components/motion/ReplyDialog";
import { Button } from "@/components/ui/Button";
import { LetterIcon, PhoneIcon } from "@/components/ui/Icons";
import { nameIn, ownLang } from "@/lib/domain/display";
import type { Member, Word } from "@/lib/domain/types";
import { getStrings, type UiLang } from "@/lib/i18n";
import { PromiseButton } from "./PromiseButton";

/** The two things you can do with a word from home: call, or send word back. */
export function CallCardActions({
  word,
  from,
  you,
  lang,
  sample = true,
  promised,
}: {
  word: Word;
  from: Member;
  you: Member;
  lang: UiLang;
  sample?: boolean;
  /** The time already promised to her, worded for the reader, when there is one. */
  promised?: string;
}) {
  const [open, setOpen] = useState<"connect" | "reply" | null>(null);
  const t = getStrings(lang);
  return (
    <>
      <div className="mt-7 flex flex-col gap-3 sm:flex-row">
        <Button
          variant="call"
          size="xl"
          className="sm:flex-1"
          onClick={() => setOpen("connect")}
        >
          <PhoneIcon size={22} />
          {t.card.call(nameIn(from, lang))}
        </Button>
        <Button variant="outline" size="xl" onClick={() => setOpen("reply")}>
          <LetterIcon size={20} />
          {t.card.reply}
        </Button>
      </div>
      {/* A promise sits between calling now and writing back: a time, kept in the open. */}
      <div className="mt-3">
        <PromiseButton word={word} elder={from} you={you} lang={lang} promised={promised} />
      </div>
      <ConnectDialog
        open={open === "connect"}
        onClose={() => setOpen(null)}
        you={you}
        elder={from}
        word={word}
        lang={lang}
        sample={sample}
      />
      <ReplyDialog
        open={open === "reply"}
        onClose={() => setOpen(null)}
        you={you}
        elder={from}
        lang={lang}
        into={word.spokenLang ?? ownLang(from)}
      />
    </>
  );
}
