"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { ReplyDialog } from "@/components/motion/ReplyDialog";
import { nameIn, ownLang } from "@/lib/domain/display";
import type { Member } from "@/lib/domain/types";
import { getStrings, speechLangFor, type UiLang } from "@/lib/i18n";

export interface NeedRow {
  id: string;
  /** The thing, in the reader's language. */
  thing: string;
  /** The same in her own script, when that differs from the reader's. */
  own?: string;
  /** When she said it, worded for the reader. */
  said: string;
  done: boolean;
  /** Who took care of it, worded for the reader. */
  doneLabel?: string;
}

export interface NeedGroup {
  elder: Member;
  rows: NeedRow[];
}

/**
 * What she has said she needs, for the family to tick off. The reading that
 * makes her card finds these in her words, so nothing here costs a call.
 * A tick is kept at once; telling her is the family's own word, sent the
 * usual way, and only if they choose to.
 */
export function NeedsList({
  groups,
  you,
  lang,
  className = "",
}: {
  groups: NeedGroup[];
  you: Member;
  lang: UiLang;
  className?: string;
}) {
  const router = useRouter();
  const titleId = useId();
  const t = getStrings(lang);
  /** Ticks made on this screen, ahead of the page catching up. */
  const [marks, setMarks] = useState<Record<string, boolean>>({});
  /** Ticked just now, so the tick draws and the line strikes through once. */
  const [justNow, setJustNow] = useState<string[]>([]);
  const [failed, setFailed] = useState(false);
  const [telling, setTelling] = useState<{ elder: Member; thing: string } | null>(null);

  const mark = async (id: string, done: boolean) => {
    setFailed(false);
    setMarks((before) => ({ ...before, [id]: done }));
    setJustNow((before) => (done ? [...before.filter((one) => one !== id), id] : before.filter((one) => one !== id)));
    try {
      const response = await fetch("/api/needs", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id, done }),
      });
      if (!response.ok) throw new Error("not saved");
      // The page behind now says who took care of it.
      router.refresh();
    } catch {
      setMarks((before) => ({ ...before, [id]: !done }));
      setJustNow((before) => before.filter((one) => one !== id));
      setFailed(true);
    }
  };

  if (groups.length === 0) return null;
  return (
    <section
      aria-labelledby={titleId}
      className={`rounded-card border border-marigold/40 bg-marigold-tint/55 p-5 shadow-card sm:p-6 ${className}`}
    >
      <h2 id={titleId} className="sr-only">
        {t.needs.title}
      </h2>
      <div className="space-y-5">
        {groups.map(({ elder, rows }) => {
          const name = nameIn(elder, lang);
          return (
            <div key={elder.id}>
              <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-marigold-deep">
                {t.needs.of(name)}
              </h3>
              <ul className="mt-1.5">
                {rows.map((row) => {
                  const done = marks[row.id] ?? row.done;
                  const drawn = justNow.includes(row.id);
                  return (
                    <li
                      key={row.id}
                      className="flex items-start gap-1.5 border-b border-dotted border-ink/15 py-1.5 last:border-b-0"
                    >
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={done}
                        aria-label={done ? t.needs.untick(row.thing) : t.needs.tick(row.thing)}
                        onClick={() => void mark(row.id, !done)}
                        className="group -ml-2.5 grid size-11 shrink-0 place-items-center rounded-full"
                      >
                        <span
                          className={`grid size-6 place-items-center rounded-md border-[1.5px] transition-colors duration-200 ${
                            done
                              ? `border-leaf bg-leaf text-paper ${drawn ? "need-pop" : ""}`
                              : "border-marigold-deep bg-card group-hover:bg-marigold-tint"
                          }`}
                        >
                          {done ? (
                            <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true">
                              <path
                                className={drawn ? "tick-draw" : undefined}
                                d="M3.5 8.3l2.9 2.9 6-6.4"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                          ) : null}
                        </span>
                      </button>
                      <div className="min-w-0 flex-1 py-2">
                        <p className={`leading-6 ${done ? "text-ink-soft" : "font-medium text-ink"}`}>
                          <span className={done ? (drawn ? "need-strike" : "need-struck") : undefined}>{row.thing}</span>
                        </p>
                        <p className={`text-sm leading-5 ${done ? "text-leaf" : "text-ink-faint"}`}>
                          {done ? (
                            (row.done && row.doneLabel) || t.needs.doneByYou
                          ) : (
                            <>
                              {row.own ? (
                                <>
                                  <span lang={ownLang(elder)}>{row.own}</span>
                                  {" · "}
                                </>
                              ) : null}
                              {row.said}
                            </>
                          )}
                        </p>
                      </div>
                      {done ? (
                        <button
                          type="button"
                          onClick={() => setTelling({ elder, thing: row.thing })}
                          className="mt-1.5 inline-flex min-h-9 shrink-0 items-center rounded-full border-[1.5px] border-ink/20 bg-card/70 px-3.5 text-sm font-semibold text-ink transition-colors hover:border-ink/45 hover:bg-card"
                        >
                          {t.needs.tell(name)}
                        </button>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>
      {failed ? (
        <p role="alert" className="mt-3 text-sm font-medium text-kumkum-deep">
          {t.needs.failed}
        </p>
      ) : null}
      {/* Which model did what, said where the work shows. */}
      <p className="mt-3 text-xs leading-5 text-ink-faint">{t.needs.credit}</p>
      {telling ? (
        <ReplyDialog
          open
          onClose={() => setTelling(null)}
          you={you}
          elder={telling.elder}
          lang={lang}
          into={speechLangFor(telling.elder.lang)}
          startWith={t.needs.tellText(nameIn(telling.elder, lang), telling.thing)}
        />
      ) : null}
    </section>
  );
}
