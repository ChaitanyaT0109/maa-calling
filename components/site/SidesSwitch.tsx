import Link from "next/link";
import { nameIn } from "@/lib/domain/display";
import type { Member } from "@/lib/domain/types";
import { getStrings, type UiLang } from "@/lib/i18n";

/**
 * The sample family is two phones in one browser: the family's, and hers.
 * This strip says which one you are holding and hands you the other, so one
 * person with one device can speak as her, read as them, answer, and hear it
 * as her. A real family never sees it: there, each phone is only itself.
 */
export function SidesSwitch({
  lang,
  you,
  elder,
  side,
  setUp = false,
}: {
  lang: UiLang;
  you: Member;
  elder: Member;
  /** Whose phone this page is. */
  side: "family" | "elder";
  /** Offer "Set up your own" where families of one's own are switched on. */
  setUp?: boolean;
}) {
  const t = getStrings(lang);
  const sides = [
    { id: "family" as const, name: nameIn(you, lang), href: `/${lang}/family` },
    { id: "elder" as const, name: nameIn(elder, lang), href: `/${lang}/call/${elder.id}` },
  ];
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[0.92rem] text-ink-soft">
      <nav
        aria-label={t.sides.label}
        className="flex max-w-full items-center gap-2 rounded-full bg-paper-deep/80 py-1 pl-4 pr-1"
      >
        <span className="min-w-0 py-1 leading-5">{t.sides.label}</span>
        <span className="flex shrink-0 items-center gap-0.5">
          {sides.map((option) => {
            const here = option.id === side;
            return (
              <Link
                key={option.id}
                href={option.href}
                aria-current={here ? "page" : undefined}
                className={`flex h-10 items-center rounded-full px-3.5 font-semibold transition-colors duration-200 ${
                  here ? "bg-ink text-paper" : "text-ink-soft hover:bg-ink/5 hover:text-ink"
                }`}
              >
                {t.sides.of(option.name)}
              </Link>
            );
          })}
        </span>
      </nav>
      {setUp ? (
        <Link href="/start" className="inline-flex min-h-10 items-center font-semibold text-kumkum-deep underline-offset-4 hover:underline">
          {t.family.setUpOwn}
        </Link>
      ) : null}
    </div>
  );
}
