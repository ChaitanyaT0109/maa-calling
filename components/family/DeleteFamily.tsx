"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { Modal } from "@/components/motion/Modal";
import { CheckIcon } from "@/components/ui/Icons";

export type DeleteLabels = {
  title: string;
  body: string;
  only: string;
  ask: string;
  atOnce: string;
  list: readonly string[];
  sarvam: string;
  policy: string;
  tick: string;
  go: string;
  keep: string;
  working: string;
  failed: string;
  doneTitle: string;
  doneBody: string;
  back: string;
  close: string;
};

/**
 * The organiser's way to remove the whole family and everything kept for it.
 * Nothing is sent until the box is ticked and the red button is pressed, and
 * once it is done this device has no family left, so the only way on is out.
 */
export function DeleteFamily({ labels }: { labels: DeleteLabels }) {
  const router = useRouter();
  const id = useId();
  const [open, setOpen] = useState(false);
  const [sure, setSure] = useState(false);
  const [state, setState] = useState<"idle" | "working" | "failed" | "done">("idle");

  const leave = () => {
    router.replace("/");
    router.refresh();
  };

  const close = () => {
    // Once the family is gone this page has nothing true left to show.
    if (state === "done") return leave();
    if (state === "working") return;
    setOpen(false);
    setSure(false);
    setState("idle");
  };

  const remove = async () => {
    if (!sure || state === "working") return;
    setState("working");
    try {
      const response = await fetch("/api/family", {
        method: "DELETE",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ confirm: true }),
      });
      setState(response.ok ? "done" : "failed");
    } catch {
      setState("failed");
    }
  };

  return (
    <section
      aria-labelledby={`${id}-title`}
      className="animate-rise mt-12 rounded-card border-[1.5px] border-kumkum bg-card p-5 sm:flex sm:items-center sm:justify-between sm:gap-6 sm:p-6"
    >
      <div className="min-w-0">
        <h2 id={`${id}-title`} className="font-semibold text-kumkum-deep">
          {labels.title}
        </h2>
        <p className="mt-1 text-[0.95rem] text-ink-soft">{labels.body}</p>
        <p className="mt-1 text-sm text-ink-faint">{labels.only}</p>
      </div>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-4 inline-flex min-h-12 w-full shrink-0 items-center justify-center rounded-full border-[1.5px] border-kumkum bg-card px-6 text-[0.95rem] font-semibold text-kumkum-deep transition-colors hover:bg-kumkum-tint sm:mt-0 sm:w-auto"
      >
        {labels.title}
      </button>

      <Modal open={open} onClose={close} labelledBy={`${id}-ask`} closeLabel={labels.close}>
        {state === "done" ? (
          <div className="text-center" role="status">
            <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-leaf-tint text-leaf">
              <CheckIcon size={28} />
            </span>
            <h2 id={`${id}-ask`} className="mt-4 font-display text-2xl font-semibold">
              {labels.doneTitle}
            </h2>
            <p className="mt-2 text-ink-soft">{labels.doneBody}</p>
            <button
              type="button"
              onClick={leave}
              className="mt-6 inline-flex min-h-12 w-full items-center justify-center rounded-full bg-leaf px-6 font-semibold text-card transition-colors hover:bg-leaf-soft"
            >
              {labels.back}
            </button>
          </div>
        ) : (
          <div>
            <h2 id={`${id}-ask`} className="pr-10 font-display text-2xl font-semibold">
              {labels.ask}
            </h2>
            <p className="mt-3 text-sm font-semibold text-ink-soft">{labels.atOnce}</p>
            <ul className="mt-1.5 list-disc space-y-1 pl-5 text-[0.95rem] text-ink-soft">
              {labels.list.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <p className="mt-4 rounded-xl bg-marigold-tint px-3.5 py-3 text-sm text-marigold-deep">
              {labels.sarvam}{" "}
              <Link href="/privacy#share" target="_blank" className="font-semibold underline underline-offset-4">
                {labels.policy}
              </Link>
            </p>
            <label className="mt-4 flex min-h-11 cursor-pointer items-center gap-3 text-[0.95rem] font-semibold">
              <input
                type="checkbox"
                checked={sure}
                onChange={(event) => setSure(event.target.checked)}
                disabled={state === "working"}
                className="size-5 shrink-0 accent-kumkum"
              />
              {labels.tick}
            </label>
            {state === "failed" ? (
              <p role="alert" className="mt-2 text-sm font-semibold text-kumkum-deep">
                {labels.failed}
              </p>
            ) : null}
            <div className="mt-5 flex flex-col gap-2.5 sm:flex-row-reverse">
              <button
                type="button"
                onClick={remove}
                disabled={!sure || state === "working"}
                className="inline-flex min-h-12 items-center justify-center rounded-full bg-kumkum px-6 font-semibold text-card transition-colors hover:bg-kumkum-deep disabled:bg-paper-deep disabled:text-ink-faint"
              >
                {state === "working" ? labels.working : labels.go}
              </button>
              <button
                type="button"
                onClick={close}
                disabled={state === "working"}
                className="inline-flex min-h-12 items-center justify-center rounded-full border border-line bg-card px-6 font-semibold text-ink transition-colors hover:bg-paper-deep disabled:opacity-60"
              >
                {labels.keep}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </section>
  );
}
