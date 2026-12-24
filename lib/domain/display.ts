import { uiLangFor, type UiLang } from "../i18n/languages";
import type { Member } from "./types";

/** A person's name in the reader's language. */
export function nameIn(member: Member, lang: UiLang): string {
  return member.name[lang];
}

/**
 * A person's name in their own script, when that differs from the reader's.
 * Shown beside the name, so a Hindi reader still sees అమ్మ as Amma writes it.
 */
export function ownScriptName(member: Member, lang: UiLang): string | undefined {
  const own = uiLangFor(member.lang);
  return own === lang ? undefined : member.name[own];
}

/** The interface language closest to what this person speaks. */
export function ownLang(member: Member): UiLang {
  return uiLangFor(member.lang);
}
