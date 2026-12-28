"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { DialMark } from "@/components/brand/DialMark";
import { Button, ButtonLink } from "@/components/ui/Button";
import { CheckIcon, LetterIcon, ShieldIcon } from "@/components/ui/Icons";
import { firstLetter } from "@/lib/family/member";
import { SPEECH_LANGS, speechInfo, type SpeechLang } from "@/lib/i18n";
import { elderStrings } from "@/lib/i18n/elder";
import { inviteMessage } from "@/lib/i18n/invite";

interface Elder {
  id: string;
  name: string;
  nameNative: string | null;
  lang: SpeechLang;
}

export type StartState =
  | { step: "closed" }
  | { step: "signin"; google: boolean; problem?: string }
  | { step: "form"; yourName: string }
  | { step: "manage"; reads: string; elders: Elder[]; canSignBackIn: boolean };

const KIN = ["mother", "father", "grandmother", "grandfather", "aunt", "uncle", "other"] as const;
const YOU_ARE = ["son", "daughter", "grandson", "granddaughter", "other"] as const;
const READS = [
  ["en", "English"],
  ["hi", "हिन्दी"],
  ["te", "తెలుగు"],
  ["ta", "தமிழ்"],
  ["kn", "ಕನ್ನಡ"],
] as const;

const PROBLEMS: Record<string, string> = {
  your_name: "Please type your name.",
  her_name: "Please type what you call her.",
  her_language: "Please choose the language she speaks.",
  phone: "That does not look like an Indian mobile number. Leave it empty if you are not sure.",
  sign_in_first: "Please sign in first.",
  already_set_up: "Your family is already set up.",
};

const field =
  "mt-1.5 block h-12 w-full rounded-xl border-[1.5px] border-line bg-card px-3.5 text-base text-ink outline-none transition-colors placeholder:text-ink-faint focus:border-marigold-deep";

export function StartFlow({ initial }: { initial: StartState }) {
  const router = useRouter();
  const [sent, setSent] = useState<{ elder: Elder; link: string; reads: string } | null>(null);

  if (initial.step === "closed") {
    return (
      <Shell eyebrow="Set up your family" title="Not open here yet.">
        <p className="max-w-xl text-lg leading-8 text-ink-soft">
          This copy of Maa Calling has not switched on families of your own. You can still try everything with the
          sample family.
        </p>
        <div className="mt-8">
          <ButtonLink href="/en/call/amma?tour=1" variant="call" size="lg">
            Try the sample family
          </ButtonLink>
        </div>
      </Shell>
    );
  }

  if (sent) return <HerLink elder={sent.elder} link={sent.link} reads={sent.reads} fresh />;
  if (initial.step === "signin") return <SignIn google={initial.google} problem={initial.problem} onDone={() => router.refresh()} />;
  if (initial.step === "form") {
    return <AddHer yourName={initial.yourName} onDone={(elder, link, reads) => setSent({ elder, link, reads })} />;
  }
  return <Manage elders={initial.elders} reads={initial.reads} canSignBackIn={initial.canSignBackIn} />;
}

function Shell({
  step,
  eyebrow,
  title,
  children,
  aside,
}: {
  step?: number;
  eyebrow: string;
  title: string;
  children: React.ReactNode;
  aside?: React.ReactNode;
}) {
  return (
    <div className="mx-auto grid w-full max-w-5xl flex-1 grid-cols-[minmax(0,1fr)] items-start gap-10 px-5 pb-16 pt-6 sm:px-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:pt-12">
      <section className="animate-rise">
        <p className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.2em] text-marigold-deep">
          {eyebrow}
          {step ? (
            <span aria-label={`Step ${step} of 3`} className="flex gap-1">
              {[1, 2, 3].map((n) => (
                <span key={n} className={`h-1.5 w-6 rounded-full ${n <= step ? "bg-kumkum" : "bg-ink/12"}`} />
              ))}
            </span>
          ) : null}
        </p>
        <h1 className="mt-3 font-display text-4xl font-semibold !leading-tight tracking-tight sm:text-5xl">{title}</h1>
        <div className="mt-6">{children}</div>
      </section>
      {aside ? <aside className="animate-rise lg:pt-10" style={{ animationDelay: "120ms" }}>{aside}</aside> : null}
    </div>
  );
}

function Promises() {
  return (
    <>
      <PromiseList />
      <p className="mt-4 text-center text-sm text-ink-faint">
        What is kept, who handles it and how to have it deleted:{" "}
        <Link
          href="/privacy"
          className="inline-flex min-h-10 items-center font-semibold text-ink-soft underline underline-offset-4 hover:text-ink"
        >
          Privacy Policy
        </Link>
      </p>
    </>
  );
}

function PromiseList() {
  return (
    <ul className="space-y-3 rounded-card border border-line bg-card p-6 text-[0.95rem] leading-7 text-ink-soft shadow-card">
      {[
        "We never ask for a password or an OTP, from you or from her.",
        "We keep your first name. We do not keep your email.",
        "Elders never sign in. She gets one link that opens her dial.",
        "Her voice and words stay inside your family. No one outside it can open them.",
      ].map((line) => (
        <li key={line} className="flex gap-3">
          <ShieldIcon size={20} className="mt-1 shrink-0 text-leaf" />
          <span>{line}</span>
        </li>
      ))}
    </ul>
  );
}

function SignIn({ google, problem, onDone }: { google: boolean; problem?: string; onDone: () => void }) {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const startHere = async () => {
    setBusy(true);
    setFailed(false);
    try {
      const response = await fetch("/api/start", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name }),
      });
      if (!response.ok) throw new Error("not started");
      onDone();
    } catch {
      setFailed(true);
      setBusy(false);
    }
  };

  return (
    <Shell step={1} eyebrow="Set up your family" title="First, so only you can manage it." aside={<Promises />}>
      <p className="max-w-xl text-lg leading-8 text-ink-soft">
        One minute, three steps. You sign in, tell the operator who to listen to, and send her one link.
      </p>
      {problem === "failed" ? (
        <p role="alert" className="mt-5 rounded-xl bg-kumkum-tint px-4 py-3 text-[0.95rem] text-kumkum-deep">
          That sign-in did not go through. Please try once more.
        </p>
      ) : null}
      {google ? (
        <div className="mt-8">
          {/* A plain form, not a link: this address sends the browser away to Google, so nothing may fetch it ahead of time. */}
          <form action="/auth/google" method="get">
            <input type="hidden" name="next" value="/start" />
            <button
              type="submit"
              className="inline-flex h-14 items-center gap-3 rounded-full border-[1.5px] border-ink/20 bg-card px-7 text-base font-semibold text-ink shadow-card transition-[transform,border-color] duration-200 hover:-translate-y-0.5 hover:border-ink/45"
            >
              <GoogleG />
              Continue with Google
            </button>
          </form>
          <p className="mt-4 max-w-md text-sm leading-6 text-ink-faint">
            Google tells us it is you and your first name. Nothing else is asked for or kept.
          </p>
        </div>
      ) : null}
      {/* The second door, and the only one where Google sign-in is not switched on. */}
      {google ? (
        <p className="mt-9 flex max-w-md items-center gap-3 text-sm font-medium text-ink-faint">
          <span aria-hidden="true" className="h-px flex-1 bg-line" />
          or, without signing in
          <span aria-hidden="true" className="h-px flex-1 bg-line" />
        </p>
      ) : null}
      <div className={`${google ? "mt-6" : "mt-8"} max-w-md`}>
        <label className="block text-sm font-semibold text-ink">
          Your first name
          <input className={field} value={name} onChange={(event) => setName(event.target.value)} maxLength={40} autoComplete="given-name" placeholder="Karthik" />
        </label>
        <div className="mt-5">
          <Button variant={google ? "outline" : "solid"} size="lg" onClick={startHere} disabled={busy}>
            Start on this device
          </Button>
        </div>
        <p className="mt-4 text-sm leading-6 text-ink-faint">
          {google
            ? "This device will then hold the only way in to your family. That is fine for trying it out. For a family you mean to keep, use Google."
            : "Google sign-in is not switched on here, so this device will hold the only way in to your family."}
        </p>
        {failed ? (
          <p role="alert" className="mt-3 text-sm text-kumkum-deep">
            That did not go through. Please try once more.
          </p>
        ) : null}
      </div>
    </Shell>
  );
}

function AddHer({ yourName, onDone }: { yourName: string; onDone: (elder: Elder, link: string, reads: string) => void }) {
  const [you, setYou] = useState({ name: yourName, youAre: "son", reads: "en" });
  const [her, setHer] = useState({ name: "", kin: "mother", lang: "te" as SpeechLang, place: "", phone: "" });
  const [native, setNative] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const asked = useRef(0);

  // Her name in her own script, a moment after the typing stops.
  useEffect(() => {
    const name = her.name.trim();
    if (name === "" || her.lang === "en") return;
    const mine = ++asked.current;
    const timer = setTimeout(async () => {
      try {
        const response = await fetch("/api/name", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ name, lang: her.lang }),
        });
        if (!response.ok) return;
        const answer = (await response.json()) as { native?: string };
        if (mine === asked.current && answer.native) setNative(answer.native);
      } catch {
        // The name as typed is used instead.
      }
    }, 650);
    return () => clearTimeout(timer);
  }, [her.name, her.lang]);

  const shown = her.name.trim() === "" ? "" : her.lang === "en" ? her.name.trim() : native;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setProblem(null);
    try {
      const response = await fetch("/api/family", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ you, her: { ...her, nameNative: shown && shown !== her.name.trim() ? shown : undefined } }),
      });
      const answer = (await response.json()) as { elder?: Elder; link?: string; error?: string; field?: string };
      if (!response.ok || !answer.elder || !answer.link) {
        setProblem(PROBLEMS[answer.field ?? answer.error ?? ""] ?? "That did not go through. Please try once more.");
        setBusy(false);
        return;
      }
      onDone(answer.elder, answer.link, you.reads);
    } catch {
      setProblem("That did not go through. Please try once more.");
      setBusy(false);
    }
  };

  const select = `${field} appearance-none pr-10`;
  return (
    <Shell
      step={2}
      eyebrow="Set up your family"
      title="Who should the operator listen to?"
      aside={<HerScreen lang={her.lang} name={shown} />}
    >
      <form onSubmit={submit} className="grid max-w-xl gap-4 sm:grid-cols-2">
        <label className="block text-sm font-semibold text-ink">
          Your first name
          <input className={field} required maxLength={40} value={you.name} onChange={(e) => setYou({ ...you, name: e.target.value })} autoComplete="given-name" placeholder="Karthik" />
        </label>
        <label className="block text-sm font-semibold text-ink">
          You are her or his
          <select className={select} value={you.youAre} onChange={(e) => setYou({ ...you, youAre: e.target.value })}>
            {YOU_ARE.map((option) => (
              <option key={option} value={option}>
                {option[0].toUpperCase() + option.slice(1)}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-semibold text-ink">
          What you call her or him
          <input className={field} required maxLength={40} value={her.name} onChange={(e) => { setHer({ ...her, name: e.target.value }); setNative(""); }} placeholder="Amma" autoComplete="off" />
        </label>
        <label className="block text-sm font-semibold text-ink">
          She or he is your
          <select className={select} value={her.kin} onChange={(e) => setHer({ ...her, kin: e.target.value })}>
            {KIN.map((option) => (
              <option key={option} value={option}>
                {option[0].toUpperCase() + option.slice(1)}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-semibold text-ink">
          Speaks
          <select className={select} value={her.lang} onChange={(e) => { setHer({ ...her, lang: e.target.value as SpeechLang }); setNative(""); }}>
            {SPEECH_LANGS.filter((lang) => lang !== "en").map((lang) => (
              <option key={lang} value={lang}>
                {speechInfo(lang).name} ({speechInfo(lang).nativeName})
              </option>
            ))}
            <option value="en">English</option>
          </select>
        </label>
        <label className="block text-sm font-semibold text-ink">
          Lives in <span className="font-normal text-ink-faint">(optional)</span>
          <input className={field} maxLength={40} value={her.place} onChange={(e) => setHer({ ...her, place: e.target.value })} placeholder="Guntur" autoComplete="off" />
        </label>
        <label className="block text-sm font-semibold text-ink">
          Phone number <span className="font-normal text-ink-faint">(optional)</span>
          <input className={field} inputMode="tel" maxLength={20} value={her.phone} onChange={(e) => setHer({ ...her, phone: e.target.value })} placeholder="98480 12345" autoComplete="off" />
        </label>
        <label className="block text-sm font-semibold text-ink">
          You read in
          <select className={select} value={you.reads} onChange={(e) => setYou({ ...you, reads: e.target.value })}>
            {READS.map(([code, label]) => (
              <option key={code} value={code}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <p className="text-sm leading-6 text-ink-faint sm:col-span-2">
          The phone number is only so the Call button can ring it. It is never shown on her screen.
        </p>
        {problem ? (
          <p role="alert" className="rounded-xl bg-kumkum-tint px-4 py-3 text-[0.95rem] text-kumkum-deep sm:col-span-2">
            {problem}
          </p>
        ) : null}
        <div className="sm:col-span-2">
          <Button variant="solid" size="lg" type="submit" disabled={busy}>
            <LetterIcon size={20} />
            Make the link
          </Button>
        </div>
      </form>
    </Shell>
  );
}

/** What she will see when she opens her link: her greeting in her script, and one dial. */
function HerScreen({ lang, name }: { lang: SpeechLang; name: string }) {
  const t = elderStrings(lang);
  const tag = speechInfo(lang).tag;
  return (
    <div className="rounded-card border border-line bg-card p-6 text-center shadow-card sm:p-8">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-marigold-deep">What they will see</p>
      <p lang={tag} className="mt-6 min-h-[2.6rem] font-display text-2xl !leading-[1.5] text-ink-soft sm:text-3xl">
        {name ? (
          <>
            {t.greeting("").replace(/[,،]?\s*$/, "")},{" "}
            {/* Keyed by the name, so each new spelling writes itself in. */}
            <span key={name} className="name-write text-ink">
              {name}
            </span>
          </>
        ) : (
          t.greeting("").replace(/[,،]?\s*$/, "")
        )}
      </p>
      <DialMark size={148} className="mx-auto mt-5 text-kumkum" />
      <p lang={tag} className="mt-5 font-display text-2xl font-semibold !leading-[1.4] tracking-tight">
        {t.press}
      </p>
      <p lang={tag} className="mx-auto mt-2 max-w-xs text-base !leading-[1.7] text-ink-soft">
        {t.pressHint}
      </p>
    </div>
  );
}

/** Her link, ready to send. The envelope travels the cord to her while it waits. */
function HerLink({ elder, link, reads, fresh = false }: { elder: Elder; link: string; reads: string; fresh?: boolean }) {
  const [copied, setCopied] = useState(false);
  const shownName = elder.nameNative ?? elder.name;
  const message = inviteMessage(shownName, elder.lang, link);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Shell
      step={3}
      eyebrow="Set up your family"
      title={`Send ${elder.name} the link.`}
      aside={
        <div className="rounded-card border border-line bg-card p-6 text-center shadow-card sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-marigold-deep">On its way</p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-ink font-display text-lg text-paper">
              <LetterIcon size={20} />
            </span>
            <svg viewBox="0 0 268 32" className="h-8 min-w-0 flex-1" aria-hidden="true">
              <path d="M6 16 C 50 0, 90 32, 140 16 S 220 0, 262 16" fill="none" stroke="var(--color-leaf)" strokeWidth="2.5" strokeLinecap="round" />
              <rect className="env-fly" x="-9" y="-7" width="18" height="14" rx="2.5" fill="var(--color-marigold)" />
            </svg>
            <span lang={speechInfo(elder.lang).tag} className="avatar-lit flex size-12 shrink-0 items-center justify-center rounded-full bg-leaf font-display text-xl text-paper">
              {firstLetter(shownName)}
            </span>
          </div>
          <p lang={speechInfo(elder.lang).tag} className="mt-6 whitespace-pre-line rounded-2xl bg-paper-deep/70 px-4 py-3 text-left text-[0.95rem] !leading-[1.7] text-ink-soft">
            {message.replace(link, "")}
            <span className="break-all text-ink-faint">{link}</span>
          </p>
        </div>
      }
    >
      <p className="max-w-xl text-lg leading-8 text-ink-soft">
        It opens straight to the dial, in {speechInfo(elder.lang).name}. It works once, on one phone, for 7 days. Tapping
        the same message again later opens the dial on that phone.
      </p>
      <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <a
          href={`https://wa.me/?text=${encodeURIComponent(message)}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-14 items-center justify-center gap-2.5 whitespace-nowrap rounded-full bg-leaf px-7 text-base font-semibold text-paper shadow-card transition-transform duration-200 hover:-translate-y-0.5"
        >
          <LetterIcon size={20} />
          Send on WhatsApp
        </a>
        <Button variant="outline" size="lg" onClick={copy}>
          {copied ? <CheckIcon size={18} /> : null}
          {copied ? "Copied" : "Copy the link"}
        </Button>
      </div>
      <p aria-live="polite" className="mt-4 text-sm leading-6 text-ink-faint">
        {fresh ? "This is the only time the link is shown. If it is lost, make a new one here; the old one stops working." : "A newer link cancels the one before it."}
      </p>
      <div className="mt-8">
        <ButtonLink href={`/${reads}/family`} variant="call" size="lg">
          Open my family
        </ButtonLink>
      </div>
    </Shell>
  );
}

/** For someone whose family is already set up: a fresh link for each elder. */
function Manage({ elders, reads, canSignBackIn }: { elders: Elder[]; reads: string; canSignBackIn: boolean }) {
  const [made, setMade] = useState<{ elder: Elder; link: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  const make = async (elder: Elder) => {
    setBusy(elder.id);
    setFailed(false);
    try {
      const response = await fetch("/api/invites", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ memberId: elder.id }),
      });
      const answer = (await response.json()) as { link?: string };
      if (!response.ok || !answer.link) throw new Error("no link");
      setMade({ elder, link: answer.link });
    } catch {
      setFailed(true);
    } finally {
      setBusy(null);
    }
  };

  if (made) return <HerLink elder={made.elder} link={made.link} reads={reads} />;
  return (
    <Shell eyebrow="Your family" title="Your family is set up." aside={<Promises />}>
      <p className="max-w-xl text-lg leading-8 text-ink-soft">
        If a link was lost or has run out, make a new one. The old one stops working at once.
      </p>
      <ul className="mt-6 max-w-xl space-y-3">
        {elders.map((elder) => (
          <li key={elder.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-card px-4 py-3 shadow-card">
            <span className="font-semibold">
              {elder.name}
              {elder.nameNative ? <span lang={speechInfo(elder.lang).tag} className="font-normal text-ink-faint"> {elder.nameNative}</span> : null}
            </span>
            <Button variant="outline" size="md" onClick={() => make(elder)} disabled={busy === elder.id}>
              Make a new link
            </Button>
          </li>
        ))}
      </ul>
      {failed ? (
        <p role="alert" className="mt-3 text-sm text-kumkum-deep">
          That did not go through. Please try once more.
        </p>
      ) : null}
      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
        <ButtonLink href={`/${reads}/family`} variant="call" size="lg">
          Open my family
        </ButtonLink>
        {/* A form, so signing out is something only this page can ask for. */}
        {canSignBackIn ? (
          <form action="/auth/signout" method="post">
            <Button variant="quiet" size="lg" type="submit">
              Sign out on this device
            </Button>
          </form>
        ) : null}
      </div>
    </Shell>
  );
}

function GoogleG() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#4285F4" d="M45.1 24.5c0-1.6-.1-3.1-.4-4.5H24v8.5h11.8c-.5 2.7-2.1 5-4.4 6.6v5.5h7.1c4.2-3.8 6.6-9.5 6.6-16.1z" />
      <path fill="#34A853" d="M24 46c5.9 0 10.9-2 14.5-5.3l-7.1-5.5c-2 1.3-4.5 2.1-7.4 2.1-5.7 0-10.5-3.800-12.300-9H4.400v5.700C8 41.100 15.400 46 24 46z" />
      <path fill="#FBBC05" d="M11.700 28.300c-.4-1.300-.7-2.800-.7-4.300s.2-2.900.7-4.300v-5.700H4.400C2.900 17 2 20.400 2 24s.9 7 2.400 10l7.300-5.700z" />
      <path fill="#EA4335" d="M24 10.700c3.200 0 6.100 1.100 8.400 3.300l6.300-6.300C34.900 4.100 29.900 2 24 2 15.400 2 8 6.900 4.400 14l7.300 5.700c1.800-5.200 6.600-9 12.300-9z" />
    </svg>
  );
}
