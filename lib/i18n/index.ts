/**
 * Interface text in every supported language.
 *
 * English is the master. Its shape, with exact wording widened to "any text",
 * is the type each other language must satisfy, so a missing or misspelt
 * key is a compile error, not a blank on someone's screen.
 */
import { en } from "./strings/en";
import { hi } from "./strings/hi";
import { kn } from "./strings/kn";
import { ta } from "./strings/ta";
import { te } from "./strings/te";
import type { UiLang } from "./languages";

type Widen<T> = T extends string
  ? string
  : T extends (...args: infer A) => string
    ? (...args: A) => string
    : { [K in keyof T]: Widen<T[K]> };

export type Strings = Widen<typeof en>;

const ALL: Record<UiLang, Strings> = { en, hi, te, ta, kn };

export function getStrings(lang: UiLang): Strings {
  return ALL[lang];
}

export * from "./languages";
