"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { PeopleIcon } from "@/components/ui/Icons";
import { LinkOut, type LinkLabels } from "./LinkOut";

/**
 * The organiser's side of asking to join: the link for the family group, and
 * the people who have opened it and are waiting for a yes. Asked in English,
 * like the set-up page that this continues.
 */
export function JoinRequests({
  waiting,
  lang,
  labels,
}: {
  waiting: { id: string; name: string; asked: string }[];
  /** The language the group message is written in: the organiser's own. */
  lang: string;
  labels: LinkLabels;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [made, setMade] = useState<{ link: string; message: string } | null>(null);

  const answer = async (id: string, accept: boolean) => {
    setBusy(id);
    setFailed(false);
    try {
      const response = await fetch(`/api/asks/${encodeURIComponent(id)}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ accept }),
      });
      if (!response.ok && response.status !== 409) throw new Error("not answered");
      router.refresh();
    } catch {
      setFailed(true);
    } finally {
      setBusy(null);
    }
  };

  const makeLink = async () => {
    setBusy("link");
    setFailed(false);
    try {
      const response = await fetch("/api/invites", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ group: true, lang }),
      });
      if (!response.ok) throw new Error("not made");
      setMade((await response.json()) as { link: string; message: string });
    } catch {
      setFailed(true);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div lang="en" className="mt-10 grid gap-5 lg:grid-cols-2">
      {waiting.length > 0 ? (
        <section aria-labelledby="asked" className="animate-rise rounded-card border border-marigold/40 bg-marigold-tint/70 p-5 shadow-card sm:p-6">
          <h2 id="asked" className="text-xs font-semibold uppercase tracking-[0.2em] text-marigold-deep">
            Asked to join
          </h2>
          <ul className="mt-3 space-y-4">
            {waiting.map((request) => (
              <li key={request.id}>
                <p className="font-semibold">{request.name}</p>
                <p className="text-sm text-ink-soft">From the group link, {request.asked}</p>
                <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
                  <button
                    type="button"
                    disabled={busy !== null}
                    onClick={() => answer(request.id, true)}
                    className="inline-flex min-h-11 flex-1 items-center justify-center rounded-full bg-ink px-5 text-[0.95rem] font-semibold text-paper transition-colors hover:bg-[#3a2f27] disabled:opacity-60"
                  >
                    Let {request.name} in
                  </button>
                  <button
                    type="button"
                    disabled={busy !== null}
                    onClick={() => answer(request.id, false)}
                    className="inline-flex min-h-11 flex-1 items-center justify-center rounded-full border-[1.5px] border-ink/20 bg-card/70 px-5 text-[0.95rem] font-semibold text-ink transition-colors hover:border-ink/45 disabled:opacity-60"
                  >
                    Not now
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section aria-labelledby="group-link" className="animate-rise rounded-card border border-line bg-card p-5 shadow-card sm:p-6">
        <h2 id="group-link" className="flex items-center gap-2.5 font-semibold">
          <PeopleIcon size={20} className="shrink-0 text-leaf" />
          Link for the family group
        </h2>
        <p className="mt-2 text-[0.95rem] leading-7 text-ink-soft">
          Safe to post in your family&apos;s WhatsApp group. Anyone who opens it can only ask; nobody gets in until you say
          yes. Making a new one cancels the one before.
        </p>
        <div className="mt-4">
          {made ? (
            <LinkOut link={made.link} message={made.message} labels={labels} wide />
          ) : (
            <button
              type="button"
              disabled={busy !== null}
              onClick={makeLink}
              className="inline-flex min-h-11 w-full items-center justify-center rounded-full bg-leaf px-5 text-[0.95rem] font-semibold text-paper transition-colors hover:bg-leaf-soft disabled:opacity-60"
            >
              Make the group link
            </button>
          )}
        </div>
      </section>

      {failed ? (
        <p role="alert" className="text-sm font-semibold text-kumkum-deep lg:col-span-2">
          That did not work. Please try again.
        </p>
      ) : null}
    </div>
  );
}
