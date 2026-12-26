"use client";

import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";
import {
  SPEECH_LANGS,
  UI_LANGS,
  isSpeechLang,
  isUiLang,
  speechInfo,
  type SpeechLang,
} from "@/lib/i18n";

/**
 * Choose the language you read in. On the elder's screen it lists every
 * language she can speak to the operator in.
 * It is the browser's own menu, so it works with a keyboard, a screen reader
 * and a phone's native picker. Changing it reloads the same page in the new
 * language, with the usual page transition.
 */
export function LanguageMenu({
  current,
  label,
  onDark = false,
  speaking = false,
  compact = false,
}: {
  current: SpeechLang;
  /** Name of the control, in the reader's language. */
  label: string;
  onDark?: boolean;
  /** List all eleven spoken languages instead of the five reading ones. */
  speaking?: boolean;
  /** On a phone, only the globe: for a header that has more to fit beside it. */
  compact?: boolean;
}) {
  const choices: readonly SpeechLang[] = speaking ? SPEECH_LANGS : UI_LANGS;
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();

  const change = (next: string) => {
    if (!isSpeechLang(next) || !choices.includes(next) || next === current) return;
    const parts = pathname.split("/");
    // Pages that live under a language swap it; any other page opens the family page.
    const target = isSpeechLang(parts[1] ?? "")
      ? ["", next, ...parts.slice(2)].join("/")
      : `/${isUiLang(next) ? next : "en"}/family`;
    startTransition(() => router.push(target));
  };

  return (
    <label
      className={`relative inline-flex items-center rounded-full border-[1.5px] transition-colors ${
        onDark
          ? "border-paper/30 text-paper hover:border-paper/60"
          : "border-ink/15 bg-card/70 text-ink hover:border-ink/40"
      } ${pending ? "opacity-60" : ""}`}
    >
      <span className="sr-only">{label}</span>
      <svg
        aria-hidden="true"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        className="pointer-events-none absolute left-2.5 text-marigold-deep sm:left-3"
      >
        <circle cx="12" cy="12" r="8.5" />
        <path d="M3.5 12h17M12 3.5c2.6 2.4 2.6 14.6 0 17M12 3.5c-2.6 2.4-2.6 14.6 0 17" />
      </svg>
      <select
        value={current}
        onChange={(event) => change(event.target.value)}
        className={`h-10 cursor-pointer appearance-none rounded-full bg-transparent text-sm font-medium !leading-normal focus:outline-none sm:w-auto sm:pl-9 sm:pr-8 sm:text-inherit ${
          compact ? "w-[3.25rem] pl-0 pr-0 text-transparent" : "pl-8 pr-7"
        }`}
      >
        {choices.map((code) => (
          <option key={code} value={code} lang={speechInfo(code).tag} className="text-ink">
            {speechInfo(code).nativeName}
          </option>
        ))}
      </select>
      <svg
        aria-hidden="true"
        width="12"
        height="12"
        viewBox="0 0 12 12"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="pointer-events-none absolute right-2.5 sm:right-3"
      >
        <path d="m2.5 4.5 3.5 3.5 3.5-3.5" />
      </svg>
    </label>
  );
}
