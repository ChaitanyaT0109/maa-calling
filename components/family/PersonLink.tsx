"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { LetterIcon } from "@/components/ui/Icons";
import { LinkOut, type LinkLabels } from "./LinkOut";

/**
 * "Send a new link" on a person's card. The link before it stops working the
 * moment this one is made, so only the newest one sent is ever live.
 */
export function PersonLink({
  memberId,
  labels,
}: {
  memberId: string;
  labels: LinkLabels & { newLink: string; failed: string };
}) {
  const router = useRouter();
  const [state, setState] = useState<"idle" | "making" | "failed">("idle");
  const [made, setMade] = useState<{ link: string; message: string } | null>(null);

  const make = async () => {
    setState("making");
    try {
      const response = await fetch("/api/invites", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ memberId }),
      });
      if (!response.ok) throw new Error("not made");
      const { link, message } = (await response.json()) as { link: string; message: string };
      setMade({ link, message });
      setState("idle");
      // The card behind now says the link is out.
      router.refresh();
    } catch {
      setState("failed");
    }
  };

  if (made) return <LinkOut link={made.link} message={made.message} labels={labels} />;
  return (
    <>
      <button
        type="button"
        onClick={make}
        disabled={state === "making"}
        className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-leaf px-5 text-[0.95rem] font-semibold text-paper transition-colors hover:bg-leaf-soft disabled:opacity-60"
      >
        <LetterIcon size={18} />
        {labels.newLink}
      </button>
      {state === "failed" ? (
        <p role="alert" className="mt-2 text-sm text-kumkum-deep">
          {labels.failed}
        </p>
      ) : null}
    </>
  );
}
