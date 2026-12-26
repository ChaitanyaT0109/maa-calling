"use client";

import { useRouter } from "next/navigation";
import { useId, useState, type FormEvent } from "react";
import { PhoneIcon } from "@/components/ui/Icons";
import { showPhone } from "@/lib/family/phone";

/**
 * The number the Call button rings for this person. Only the one who set the
 * family up sees this, and it is asked in English, like the set-up page.
 */
export function PhoneEdit({ memberId, name, phone }: { memberId: string; name: string; phone?: string }) {
  const router = useRouter();
  const id = useId();
  const [editing, setEditing] = useState(false);
  const [state, setState] = useState<"idle" | "saving" | "bad" | "failed">("idle");

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const typed = String(new FormData(event.currentTarget).get("phone") ?? "");
    setState("saving");
    try {
      const response = await fetch(`/api/members/${encodeURIComponent(memberId)}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ phone: typed }),
      });
      if (response.status === 400) return setState("bad");
      if (!response.ok) return setState("failed");
      setState("idle");
      setEditing(false);
      router.refresh();
    } catch {
      setState("failed");
    }
  };

  if (!editing) {
    return (
      <p lang="en" className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-soft">
        <PhoneIcon size={16} className="shrink-0" />
        {phone ? <span>Call button rings {showPhone(phone)}</span> : <span>No number for the Call button yet</span>}
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="min-h-9 rounded-full px-2 font-semibold text-marigold-deep underline-offset-4 hover:underline"
        >
          {phone ? "Change" : "Add a number"}
        </button>
      </p>
    );
  }
  return (
    <form lang="en" onSubmit={save} className="mt-3">
      <label htmlFor={`${id}-phone`} className="block text-sm font-semibold">
        {name}&apos;s mobile number
        <input
          id={`${id}-phone`}
          name="phone"
          inputMode="tel"
          defaultValue={phone ? showPhone(phone) : ""}
          maxLength={20}
          autoComplete="off"
          placeholder="98480 12345"
          className="mt-1.5 h-12 w-full rounded-xl border-[1.5px] border-line bg-card px-3.5 text-base text-ink outline-none transition-colors focus:border-ink/50"
        />
      </label>
      {state === "bad" ? (
        <p role="alert" className="mt-1.5 text-sm font-semibold text-kumkum-deep">
          That does not look like an Indian mobile number. Leave it empty to remove the number.
        </p>
      ) : null}
      {state === "failed" ? (
        <p role="alert" className="mt-1.5 text-sm font-semibold text-kumkum-deep">
          That did not save. Please try again.
        </p>
      ) : null}
      <div className="mt-2.5 flex gap-2">
        <button
          type="submit"
          disabled={state === "saving"}
          className="inline-flex h-11 items-center rounded-full bg-ink px-5 text-[0.95rem] font-semibold text-paper transition-colors hover:bg-[#3a2f27] disabled:opacity-60"
        >
          {state === "saving" ? "Saving" : "Save"}
        </button>
        <button
          type="button"
          onClick={() => {
            setEditing(false);
            setState("idle");
          }}
          className="inline-flex h-11 items-center rounded-full px-4 text-[0.95rem] font-semibold text-ink-soft hover:bg-ink/5"
        >
          Cancel
        </button>
      </div>
      <p className="mt-2 text-xs leading-5 text-ink-faint">Only your family sees it. It is never shown on her screen.</p>
    </form>
  );
}
