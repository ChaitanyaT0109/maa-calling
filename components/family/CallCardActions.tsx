"use client";

import { useState } from "react";
import { ConnectDialog } from "@/components/motion/ConnectDialog";
import { ReplyDialog } from "@/components/motion/ReplyDialog";
import { Button } from "@/components/ui/Button";
import { LetterIcon, PhoneIcon } from "@/components/ui/Icons";
import { nameIn, ownLang } from "@/lib/domain/display";
import type { Member, Word } from "@/lib/domain/types";
import { getStrings, type UiLang } from "@/lib/i18n";

/** The two things you can do with a word from home: call, or send word back. */
export function CallCardActions({
  word,
  from,
  you,
  lang,
  sample = true,
}: {
  word: Word;
  from: Member;
  you: Member;
  lang: UiLang;
  sample?: boolean;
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
