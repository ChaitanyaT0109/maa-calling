"use client";

import { useState, useSyncExternalStore } from "react";
import { ConnectDialog } from "@/components/motion/ConnectDialog";
import { ReplyDialog } from "@/components/motion/ReplyDialog";
import { Button } from "@/components/ui/Button";
import { LetterIcon, PhoneIcon } from "@/components/ui/Icons";
import { nameIn, ownLang } from "@/lib/domain/display";
import type { Member, Word } from "@/lib/domain/types";
import { TRY_OTP, TRY_OTP_LINE, arriveAt } from "@/lib/arrive";
import { getStrings, type UiLang } from "@/lib/i18n";
import { PromiseButton } from "./PromiseButton";

/** The home page can point straight at the promise, as #promise. */
const arrivePromise = arriveAt("promise");

const onHash = (changed: () => void) => {
  window.addEventListener("hashchange", changed);
  return () => window.removeEventListener("hashchange", changed);
};
const hashNow = () => window.location.hash;
const noHash = () => "";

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
  // A sheet that closes clears only itself: when one hands over to the other,
  // the first one's closing must not shut the second.
  const close = (which: "connect" | "reply") => () => {
    if (which === "reply") {
      setTried(true);
      // The link's name is used up, so a refresh does not open the sheet again.
      if (window.location.hash === TRY_OTP) {
        window.history.replaceState(null, "", window.location.pathname + window.location.search);
      }
    }
    setOpen((now) => (now === which ? null : now));
  };
  // Arriving from the home page's "try to ask her for an OTP": the sheet is
  // open with the line written, once.
  const hash = useSyncExternalStore(onHash, hashNow, noHash);
  const [tried, setTried] = useState(false);
  const trying = sample && hash === TRY_OTP && !tried;
  const shown = open ?? (trying ? "reply" : null);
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
      <div id="promise" ref={arrivePromise} className="mt-3 scroll-mt-24">
        <PromiseButton word={word} elder={from} you={you} lang={lang} promised={promised} />
      </div>
      <ConnectDialog
        open={shown === "connect"}
        onClose={close("connect")}
        you={you}
        elder={from}
        word={word}
        lang={lang}
        sample={sample}
      />
      <ReplyDialog
        open={shown === "reply"}
        onClose={close("reply")}
        you={you}
        elder={from}
        lang={lang}
        into={word.spokenLang ?? ownLang(from)}
        startWith={trying ? TRY_OTP_LINE : undefined}
        onCall={() => {
          setTried(true);
          setOpen("connect");
        }}
      />
    </>
  );
}
