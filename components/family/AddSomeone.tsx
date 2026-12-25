"use client";

import { useRouter } from "next/navigation";
import { useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { PlusIcon } from "@/components/ui/Icons";
import { LinkOut, type LinkLabels } from "./LinkOut";

/** Asked in English, like the set-up page that this continues. */
const ELDER_KIN = ["mother", "father", "grandmother", "grandfather", "aunt", "uncle", "other"] as const;
const READER_KIN = ["sister", "brother", "wife", "husband", "daughter", "son", "cousin", "other"] as const;
const PROBLEMS: Record<string, string> = {
  name: "Please type what you call them.",
  kin: "Please choose how they are related to you.",
  language: "Please choose a language.",
  phone: "That does not look like an Indian mobile number. Leave it empty if you are not sure.",
  family_full: "A family can have 12 people here.",
};

const field =
  "mt-1.5 h-12 w-full rounded-xl border-[1.5px] border-line bg-card px-3.5 text-base text-ink outline-none transition-colors focus:border-ink/50";
const cap = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

/**
 * Adds one more person to a family: another elder the operator should listen
 * to, or another reader. It ends with that person's own link.
 */
export function AddSomeone({
  label,
  speechLangs,
  readingLangs,
  labels,
}: {
  label: string;
  /** Languages an elder can be spoken to in, and the ones the pages are written in. */
  speechLangs: { code: string; name: string }[];
  readingLangs: { code: string; name: string }[];
  labels: LinkLabels & { failed: string };
}) {
  const router = useRouter();
  const id = useId();
  const [open, setOpen] = useState(false);
  const [role, setRole] = useState<"elder" | "family">("elder");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [made, setMade] = useState<{ name: string; link: string; message: string } | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setProblem(null);
    try {
      const response = await fetch("/api/members", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          role,
          name: form.get("name"),
          kin: form.get("kin"),
          lang: form.get("lang"),
          place: form.get("place"),
          phone: form.get("phone"),
        }),
      });
      const answer = (await response.json().catch(() => ({}))) as {
        error?: string;
        field?: string;
        link?: string;
        message?: string;
        member?: { name: string };
      };
      if (!response.ok || !answer.link || !answer.message) {
        setProblem(PROBLEMS[answer.field ?? answer.error ?? ""] ?? labels.failed);
        return;
      }
      setMade({ name: answer.member?.name ?? "", link: answer.link, message: answer.message });
      router.refresh();
    } catch {
      setProblem(labels.failed);
    } finally {
      setBusy(false);
    }
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex min-h-36 w-full flex-col items-center justify-center gap-2 rounded-card border-[1.5px] border-dashed border-marigold-deep/60 p-6 text-base font-semibold text-marigold-deep transition-colors hover:bg-marigold-tint/50"
      >
        <PlusIcon size={26} />
        {label}
      </button>
    );
  }

  if (made) {
    return (
      <section lang="en" className="rounded-card border border-line bg-card p-5 shadow-card sm:col-span-2 sm:p-6">
        <h2 className="font-display text-2xl font-semibold tracking-tight">Send {made.name} the link.</h2>
        <div className="mt-4">
          <LinkOut link={made.link} message={made.message} labels={labels} wide />
        </div>
        <div className="mt-4">
          <Button
            variant="quiet"
            onClick={() => {
              setMade(null);
              setOpen(false);
            }}
          >
            Done
          </Button>
        </div>
      </section>
    );
  }

  const kin = role === "elder" ? ELDER_KIN : READER_KIN;
  const langs = role === "elder" ? speechLangs : readingLangs;
  return (
    <section lang="en" className="animate-rise rounded-card border border-line bg-card p-5 shadow-card sm:col-span-2 sm:p-6">
      <h2 className="font-display text-2xl font-semibold tracking-tight">Who are you adding?</h2>
      <form onSubmit={submit} className="mt-4">
        <fieldset>
          <legend className="sr-only">What they will do here</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {(
              [
                ["elder", "Someone the operator listens to", "A parent or grandparent. They get one dial, in their language."],
                ["family", "Someone who reads and calls", "A sister or brother. They see word from home and can answer."],
              ] as const
            ).map(([value, title, about]) => (
              <label
                key={value}
                className={`cursor-pointer rounded-2xl border-[1.5px] p-3.5 transition-colors ${
                  role === value ? "border-ink bg-paper-deep/60" : "border-line hover:border-ink/40"
                }`}
              >
                <input
                  type="radio"
                  name="role"
                  value={value}
                  checked={role === value}
                  onChange={() => setRole(value)}
                  className="sr-only"
                />
                <span className="block font-semibold">{title}</span>
                <span className="mt-0.5 block text-sm leading-6 text-ink-soft">{about}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label htmlFor={`${id}-name`} className="block text-sm font-semibold">
            What you call them
            <input id={`${id}-name`} name="name" required maxLength={40} autoComplete="off" className={field} />
          </label>
          <label htmlFor={`${id}-kin`} className="block text-sm font-semibold">
            They are your
            <select id={`${id}-kin`} name="kin" key={role} defaultValue={kin[0]} className={field}>
              {kin.map((option) => (
                <option key={option} value={option}>
                  {cap(option)}
                </option>
              ))}
            </select>
          </label>
          <label htmlFor={`${id}-lang`} className="block text-sm font-semibold">
            {role === "elder" ? "Speaks" : "Reads in"}
            <select id={`${id}-lang`} name="lang" key={role} defaultValue={langs[0]?.code} className={field}>
              {langs.map((option) => (
                <option key={option.code} value={option.code}>
                  {option.name}
                </option>
              ))}
            </select>
          </label>
          <label htmlFor={`${id}-place`} className="block text-sm font-semibold">
            Lives in <span className="font-normal text-ink-faint">(optional)</span>
            <input id={`${id}-place`} name="place" maxLength={40} autoComplete="off" className={field} />
          </label>
          <label htmlFor={`${id}-phone`} className="block text-sm font-semibold sm:col-span-2">
            Phone number <span className="font-normal text-ink-faint">(optional)</span>
            <input id={`${id}-phone`} name="phone" inputMode="tel" maxLength={20} autoComplete="off" className={field} />
          </label>
        </div>

        {problem ? (
          <p role="alert" className="mt-3 text-sm font-semibold text-kumkum-deep">
            {problem}
          </p>
        ) : null}

        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <Button type="submit" variant="solid" size="lg" disabled={busy}>
            {busy ? "Making the link" : "Make their link"}
          </Button>
          <Button variant="quiet" size="lg" onClick={() => setOpen(false)}>
            Cancel
          </Button>
        </div>
      </form>
    </section>
  );
}
