"use client";

import { useState } from "react";
import { ConnectDialog } from "@/components/motion/ConnectDialog";
import { ReplyDialog } from "@/components/motion/ReplyDialog";
import { Button } from "@/components/ui/Button";
import { LetterIcon, PhoneIcon } from "@/components/ui/Icons";
import type { Member, Word } from "@/lib/domain/types";

/** The two things you can do with a word from home: call, or send word back. */
export function CallCardActions({
  word,
  from,
  you,
}: {
  word: Word;
  from: Member;
  you: Member;
}) {
  const [open, setOpen] = useState<"connect" | "reply" | null>(null);
  return (
    <>
      <div className="mt-7 flex flex-col gap-3 sm:flex-row">
        <Button
          variant="call"
          size="xl"
          className="flex-1"
          onClick={() => setOpen("connect")}
        >
          <PhoneIcon size={22} />
          Call {from.name}
        </Button>
        <Button variant="outline" size="xl" onClick={() => setOpen("reply")}>
          <LetterIcon size={20} />
          Send word back
        </Button>
      </div>
      <ConnectDialog
        open={open === "connect"}
        onClose={() => setOpen(null)}
        you={you}
        elder={from}
        word={word}
      />
      <ReplyDialog
        open={open === "reply"}
        onClose={() => setOpen(null)}
        you={you}
        elder={from}
      />
    </>
  );
}
