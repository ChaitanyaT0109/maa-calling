"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { ClockIcon, ShieldIcon } from "@/components/ui/Icons";
import { ASK } from "@/lib/i18n/ask";
import { UI_LANGS, languageInfo, type UiLang } from "@/lib/i18n/languages";

const CHECK_EVERY_MS = 4000;
type State = "form" | "asking" | "waiting" | "declined" | "already" | "failed" | "full";

/**
 * What someone from the family's group chat sees. They can only ask. The
 * page then waits, and opens their family by itself when the organiser says
 * yes: the device that asked is the device that is let in.
 */
export function AskToJoin({ code, organiser, already }: { code: string; organiser: string; already: boolean }) {
  const id = useId();
  const router = useRouter();
  const [lang, setLang] = useState<UiLang>("en");
  const [state, setState] = useState<State>(already ? "already" : "form");
  const t = ASK[lang];

  // Ask how this device's request stands: at once, in case it has asked before, then every few seconds while it waits.
  useEffect(() => {
    if (state !== "form" && state !== "waiting") return;
    let stopped = false;
    const check = async () => {
      try {
        const response = await fetch("/api/asks", { cache: "no-store" });
        if (!response.ok || stopped) return;
        const answer = (await response.json()) as { state: string; lang?: string | null };
        if (answer.state === "in") {
          // The device that asked is now in: go to its family.
          router.replace(`/${answer.lang ?? lang}/family`);
        } else if (answer.state === "declined" && state === "waiting") {
          setState("declined");
        } else if (answer.state === "waiting" && state === "form") {
          setState("waiting");
        }
      } catch {
        // Offline for a moment; the next check will catch up.
      }
    };
    void check();
    const timer = state === "waiting" ? window.setInterval(check, CHECK_EVERY_MS) : undefined;
    return () => {
      stopped = true;
      if (timer) window.clearInterval(timer);
    };
  }, [state, lang, router]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = String(new FormData(event.currentTarget).get("name") ?? "");
    setState("asking");
    try {
      const response = await fetch("/api/asks", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ code, name, lang }),
      });
      if (response.ok) setState("waiting");
      else if (response.status === 409) setState("already");
      else if (response.status === 429) setState("full");
      else setState("failed");
    } catch {
      setState("failed");
    }
  };

  const waiting = state === "waiting";
  return (
    <section lang={lang} className="animate-rise">
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-marigold-deep">Maa Calling</p>
      <h1 className="mt-3 font-display text-3xl font-semibold !leading-tight tracking-tight sm:text-4xl">
        {waiting ? t.waitingTitle(organiser) : t.title(organiser)}
      </h1>

      {waiting ? (
        <p role="status" className="mt-5 flex items-start gap-3 rounded-card border border-leaf/20 bg-leaf-tint p-5 text-lg leading-8 text-leaf">
          <ClockIcon size={22} className="mt-1 shrink-0" />
          {t.waitingBody}
        </p>
      ) : state === "declined" || state === "already" ? (
        <p role="status" className="mt-5 rounded-card border border-line bg-card p-5 text-lg leading-8 text-ink-soft shadow-card">
          {state === "declined" ? t.declined(organiser) : t.already}
        </p>
      ) : (
        <>
          <p className="mt-4 flex items-start gap-3 text-lg leading-8 text-ink-soft">
            <ShieldIcon size={22} className="mt-1 shrink-0 text-leaf" />
            {t.body(organiser)}
          </p>
          <form onSubmit={submit} className="mt-6 space-y-4">
            <label htmlFor={`${id}-name`} className="block text-sm font-semibold">
              {t.yourName}
              <input
                id={`${id}-name`}
                name="name"
                required
                maxLength={40}
                autoComplete="given-name"
                className="mt-1.5 h-13 w-full rounded-xl border-[1.5px] border-line bg-card px-4 text-lg text-ink outline-none transition-colors focus:border-ink/50"
              />
            </label>
            <label htmlFor={`${id}-lang`} className="block text-sm font-semibold">
              {t.reads}
              <select
                id={`${id}-lang`}
                value={lang}
                onChange={(event) => setLang(event.target.value as UiLang)}
                className="mt-1.5 h-13 w-full rounded-xl border-[1.5px] border-line bg-card px-4 text-lg text-ink outline-none transition-colors focus:border-ink/50"
              >
                {UI_LANGS.map((code) => (
                  <option key={code} value={code}>
                    {languageInfo(code).nativeName}
                  </option>
                ))}
              </select>
            </label>
            {state === "failed" || state === "full" ? (
              <p role="alert" className="text-sm font-semibold text-kumkum-deep">
                {state === "full" ? t.full : t.failed}
              </p>
            ) : null}
            <Button type="submit" variant="solid" size="lg" className="w-full" disabled={state === "asking"}>
              {state === "asking" ? t.asking : t.ask}
            </Button>
          </form>
        </>
      )}
    </section>
  );
}
